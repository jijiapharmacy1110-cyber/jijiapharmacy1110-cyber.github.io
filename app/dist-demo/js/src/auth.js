// 身分驗證
// 1) 管理員：Firebase Authentication 的 ID Token（後台用 Google 帳號登入，和現行後台相同），
//    伺服器端用 Google 公開金鑰驗簽，並確認 admins/{uid} 存在（沿用現行的管理員名單）。
// 2) 預覽：管理員在後台按「預覽」時，伺服器簽發 30 分鐘有效的 HMAC 預覽權杖。
//    只帶 ?preview=1 不會有任何效果。
const enc = new TextEncoder();
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const b64urlDecode = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

let jwksCache = { keys: null, exp: 0 };
async function jwks(fetchImpl) {
  if (jwksCache.keys && jwksCache.exp > Date.now()) return jwksCache.keys;
  const r = await fetchImpl(JWKS_URL);
  if (!r.ok) throw new Error('jwks ' + r.status);
  const m = /max-age=(\d+)/.exec(r.headers.get('cache-control') || '');
  jwksCache = { keys: (await r.json()).keys, exp: Date.now() + (m ? Number(m[1]) * 1000 : 3600e3) };
  return jwksCache.keys;
}
export const _setJwks = (keys) => { jwksCache = { keys, exp: Date.now() + 3600e3 }; };

export async function verifyFirebaseIdToken(token, projectId, { fetchImpl = fetch, now = Date.now() / 1000 } = {}) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('malformed');
  const header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])));
  const p = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
  if (header.alg !== 'RS256') throw new Error('alg');
  const jwk = (await jwks(fetchImpl)).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('kid');
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlDecode(parts[2]), enc.encode(parts[0] + '.' + parts[1]));
  if (!ok) throw new Error('signature');
  if (p.aud !== projectId || p.iss !== 'https://securetoken.google.com/' + projectId) throw new Error('audience');
  if (!(p.exp > now) || !(p.iat <= now + 300) || !(p.auth_time <= now + 300)) throw new Error('expired');
  if (!p.sub) throw new Error('subject');
  return { uid: p.sub, email: p.email || '', name: p.name || '' };
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function signPreview(secret, uid, ttlSec = 1800, now = Date.now()) {
  if (!secret || secret.length < 32) throw new Error('PREVIEW_SECRET 未設定或太短（至少 32 字元）');
  const body = b64url(enc.encode(JSON.stringify({ u: uid, e: Math.floor(now / 1000) + ttlSec })));
  const sig = b64url(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body)));
  return body + '.' + sig;
}
export async function verifyPreview(secret, token, now = Date.now()) {
  if (!secret || !token || typeof token !== 'string' || token.length > 400) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  let ok = false;
  try { ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), b64urlDecode(sig), enc.encode(body)); } catch { return null; }
  if (!ok) return null;
  const p = JSON.parse(new TextDecoder().decode(b64urlDecode(body)));
  return p.e > now / 1000 ? { uid: p.u } : null;
}
