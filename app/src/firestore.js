// Firestore REST 介面（正式環境）。用服務帳戶金鑰換取存取權杖，在 Cloudflare 伺服器端執行。
// 金鑰放在 Cloudflare 的加密環境變數 FIREBASE_SERVICE_ACCOUNT，不會出現在前端程式碼。
import { validId, newId } from './store.js';

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = new TextEncoder();
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export function encodeValue(v, key = '') {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return /At$/.test(key) && ISO.test(v) ? { timestampValue: new Date(v).toISOString() } : { stringValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map((x) => encodeValue(x)) } };
  if (typeof v === 'object') return { mapValue: { fields: encodeFields(v) } };
  return { stringValue: String(v) };
}
export function encodeFields(o) {
  const f = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) f[k] = encodeValue(v, k);
  return f;
}
export function decodeValue(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return new Date(v.timestampValue).toISOString();
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in v) return decodeFields(v.mapValue.fields || {});
  return null;
}
export function decodeFields(f) { const o = {}; for (const [k, v] of Object.entries(f || {})) o[k] = decodeValue(v); return o; }

function pemToBuf(pem) {
  const b = atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''));
  return Uint8Array.from(b, (c) => c.charCodeAt(0)).buffer;
}

export async function signServiceJwt(sa, now = Math.floor(Date.now() / 1000)) {
  const header = { alg: 'RS256', typ: 'JWT', kid: sa.private_key_id };
  const claim = { iss: sa.client_email, sub: sa.client_email, aud: 'https://oauth2.googleapis.com/token', scope: 'https://www.googleapis.com/auth/datastore', iat: now, exp: now + 3600 };
  const data = b64url(enc.encode(JSON.stringify(header))) + '.' + b64url(enc.encode(JSON.stringify(claim)));
  const key = await crypto.subtle.importKey('pkcs8', pemToBuf(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(data));
  return data + '.' + b64url(sig);
}

let tokenCache = { token: '', exp: 0, email: '' };
async function accessToken(sa, fetchImpl) {
  const now = Date.now() / 1000;
  if (tokenCache.token && tokenCache.email === sa.client_email && tokenCache.exp - 60 > now) return tokenCache.token;
  const assertion = await signServiceJwt(sa);
  const r = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + assertion,
  });
  if (!r.ok) throw new Error('service account token ' + r.status);
  const j = await r.json();
  tokenCache = { token: j.access_token, exp: now + (j.expires_in || 3600), email: sa.client_email };
  return tokenCache.token;
}

export function firestoreStore({ projectId, serviceAccount, fetchImpl = fetch, base = 'https://firestore.googleapis.com/v1' }) {
  const sa = typeof serviceAccount === 'string' ? JSON.parse(serviceAccount) : serviceAccount;
  const root = `${base}/projects/${projectId}/databases/(default)/documents`;
  async function call(path, init = {}) {
    const tok = await accessToken(sa, fetchImpl);
    const r = await fetchImpl(root + path, { ...init, headers: { ...(init.headers || {}), authorization: 'Bearer ' + tok, 'content-type': 'application/json' } });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`firestore ${init.method || 'GET'} ${r.status}`);
    return r.status === 204 ? {} : r.json();
  }
  const idOf = (name) => name.split('/').pop();
  return {
    kind: 'firestore',
    async list(col) {
      const out = []; let pageToken = '';
      do {
        const j = await call(`/${col}?pageSize=300${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`);
        for (const d of j?.documents || []) out.push({ ...decodeFields(d.fields), id: idOf(d.name) });
        pageToken = j?.nextPageToken || '';
      } while (pageToken);
      return out;
    },
    async get(col, id) {
      if (!validId(id)) return null;
      const d = await call(`/${col}/${id}`);
      return d ? { ...decodeFields(d.fields), id } : null;
    },
    async put(col, id, doc) {
      id = id || newId();
      if (!validId(id)) throw new Error('bad id');
      const { id: _d, ...rest } = doc;
      await call(`/${col}/${id}`, { method: 'PATCH', body: JSON.stringify({ fields: encodeFields(rest) }) });
      return id;
    },
    async patch(col, id, part) {
      if (!validId(id)) throw new Error('bad id');
      const { id: _d, ...rest } = part;
      const mask = Object.keys(rest).map((k) => 'updateMask.fieldPaths=' + encodeURIComponent('`' + k.replace(/`/g, '') + '`')).join('&');
      await call(`/${col}/${id}?${mask}`, { method: 'PATCH', body: JSON.stringify({ fields: encodeFields(rest) }) });
      return id;
    },
    async del(col, id) { if (validId(id)) await call(`/${col}/${id}`, { method: 'DELETE' }); },
  };
}
export const _resetTokenCache = () => { tokenCache = { token: '', exp: 0, email: '' }; };
