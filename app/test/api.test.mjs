// 單元與整合測試：node --test app/test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApp, memoryRate, cleanDoc } from '../src/router.js';
import { memoryStore } from '../src/store.js';
import { isPublic, contentIssues, localize, inquirable, project } from '../src/policy.js';
import { encodeFields, decodeFields, firestoreStore, _resetTokenCache } from '../src/firestore.js';
import { verifyFirebaseIdToken, _setJwks, signPreview, verifyPreview } from '../src/auth.js';

const seed = JSON.parse(readFileSync(new URL('../src/seed-data.json', import.meta.url)));
const SECRET = 'x'.repeat(40);
const base = 'https://test.local';
function setup(extra = {}) {
  const store = memoryStore({ ...seed, admins: [{ id: 'u1', role: 'owner' }] });
  const app = createApp({ store, previewSecret: SECRET, rate: memoryRate(), demoAuth: async (t) => (t === 'good' ? { uid: 'u1', email: 'a@b' } : t === 'stranger' ? { uid: 'u9' } : null), ...extra });
  const call = (path, init = {}) => app(new Request(base + path, init));
  const adm = (path, init = {}) => call(path, { ...init, headers: { authorization: 'Bearer good', 'content-type': 'application/json', ...(init.headers || {}) } });
  return { store, app, call, adm };
}

test('公開條件：顯示＋已審核＋排程', () => {
  const d = { name: 'x', visible: true, reviewed: true };
  assert.equal(isPublic('products', d), true);
  assert.equal(isPublic('products', { ...d, reviewed: false }), false);
  assert.equal(isPublic('products', { ...d, visible: false }), false);
  assert.equal(isPublic('products', { ...d, publishAt: '2999-01-01T00:00:00Z' }), false);
  assert.equal(isPublic('products', { ...d, unpublishAt: '2000-01-01T00:00:00Z' }), false);
  assert.equal(isPublic('products', { ...d, deletedAt: '2026-01-01T00:00:00Z' }), false);
});

test('法規防呆：藥品字詞與療效宣稱', () => {
  assert.ok(contentIssues('products', { name: '感冒成藥', category: '保健' }).length);
  assert.ok(contentIssues('products', { name: '魚油', summary: '可以降血壓' }).length);
  assert.ok(contentIssues('products', { name: 'Fish oil', translations: { en: { summary: 'lowers blood pressure' } } }).length);
  assert.equal(inquirable({ name: '處方藥代領' }), false);
  assert.ok(contentIssues('species', { name: 'x', sources: [] }).some((s) => s.includes('來源')));
});

test('翻譯需人工確認才使用，否則以中文顯示並標記', () => {
  const d = { name: '甲', translations: { en: { name: 'A', reviewed: false } } };
  assert.deepEqual([localize('products', d, 'en').name, localize('products', d, 'en').fallback], ['甲', true]);
  d.translations.en.reviewed = true;
  assert.deepEqual([localize('products', d, 'en').name, localize('products', d, 'en').fallback], ['A', false]);
});

test('公開 API 不輸出未審核物種、不輸出後台欄位', async () => {
  const { call } = setup();
  const r = await (await call('/api/public/bootstrap?lang=en')).json();
  assert.equal(r.species.length, 0, '物種預設未審核，不公開');
  assert.equal(r.members.length, 3);
  assert.equal(r.members[0].name, 'Jiduo');
  const p = (await (await call('/api/public/products')).json()).items[0];
  for (const k of ['visible', 'reviewed', 'updatedBy', 'published', 'translations', 'createdAt']) assert.ok(!(k in p), k);
});

test('?preview=1 沒有權杖時沒有任何效果；有效權杖才看得到未公開內容', async () => {
  const { call, adm } = setup();
  const a = await (await call('/api/public/species?preview=1')).json();
  assert.equal(a.items.length, 0); assert.equal(a.preview, false);
  const bad = await (await call('/api/public/species?pt=forged.token')).json();
  assert.equal(bad.items.length, 0);
  const { token } = await (await adm('/api/admin/preview-token', { method: 'POST' })).json();
  const r = await call('/api/public/species', { headers: { 'x-preview-token': token } });
  assert.equal(r.headers.get('cache-control'), 'private, no-store');
  const b = await r.json();
  assert.equal(b.preview, true); assert.equal(b.items.length, 8);
  assert.equal(await verifyPreview(SECRET, token, Date.now() + 31 * 60e3), null, '30 分鐘後失效');
});

test('管理 API：未登入、非管理員都被拒絕', async () => {
  const { call } = setup();
  assert.equal((await call('/api/admin/products')).status, 401);
  assert.equal((await call('/api/admin/products', { headers: { authorization: 'Bearer stranger' } })).status, 401);
  assert.equal((await call('/api/admin/products', { headers: { authorization: 'Bearer nope' } })).status, 401);
});

test('後台：草稿 → 審核 → 公開，並保留修改紀錄與舊站 published 欄位', async () => {
  const { adm, call, store } = setup();
  const body = { name: '測試缸', floor: '2F', category: '飼養設備', visible: true, reviewed: false, translations: { en: { name: 'Tank' } } };
  const r = await (await adm('/api/admin/products/new', { method: 'PUT', body: JSON.stringify(body) })).json();
  assert.equal(r.state.key, 'review');
  let pub = (await (await call('/api/public/products')).json()).items;
  assert.ok(!pub.some((p) => p.id === r.id));
  await adm('/api/admin/products/' + r.id, { method: 'PUT', body: JSON.stringify({ ...body, reviewed: true }) });
  pub = (await (await call('/api/public/products')).json()).items;
  assert.ok(pub.some((p) => p.id === r.id));
  assert.equal((await store.get('products', r.id)).published, true);
  const revs = (await (await adm(`/api/admin/revisions?col=products&id=${r.id}`)).json()).items;
  assert.equal(revs.length, 2);
  // 回復到第一版後需重新審核
  await adm(`/api/admin/products/${r.id}/revert`, { method: 'POST', body: JSON.stringify({ revision: revs[0].id }) });
  assert.equal((await store.get('products', r.id)).reviewed, false);
});

test('後台：有療效字詞時不能同時勾選顯示與已審核', async () => {
  const { adm } = setup();
  const r = await adm('/api/admin/products/new', { method: 'PUT', body: JSON.stringify({ name: '魚油', floor: '1F', summary: '幫助降血壓', visible: true, reviewed: true }) });
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /降血壓/);
});

test('刪除是軟刪除，可以復原', async () => {
  const { adm, store } = setup();
  await adm('/api/admin/products/legacy-2f-01', { method: 'DELETE' });
  const d = await store.get('products', 'legacy-2f-01');
  assert.ok(d.deletedAt); assert.equal(d.published, false);
  await adm('/api/admin/products/legacy-2f-01/restore', { method: 'POST' });
  assert.equal((await store.get('products', 'legacy-2f-01')).deletedAt, '');
});

test('洽詢：驗證、藥品不可詢問、流量限制', async () => {
  const { call, store } = setup();
  const send = (b) => call('/api/inquiry', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify(b) });
  assert.equal((await send({ type: '商品', contact: '', message: 'hi', consent: true })).status, 400);
  const ok = await send({ type: '商品', contact: '0912', message: '想詢問', consent: true, items: [{ id: 'legacy-2f-01', qty: 2 }] });
  assert.equal(ok.status, 201);
  const q = (await store.list('inquiries'))[0];
  assert.equal(q.status, 'new'); assert.match(q.item, /×2/);
  await store.put('products', 'drug', { name: '指示藥', category: '藥品', floor: '1F', visible: true, reviewed: true });
  assert.equal((await send({ type: '商品', contact: '0912', message: 'x', consent: true, items: [{ id: 'drug' }] })).status, 400);
  let last;
  for (let i = 0; i < 6; i++) last = await send({ type: '其他', contact: 'a', message: 'b', consent: true });
  assert.equal(last.status, 429);
  assert.equal((await call('/api/inquiry', { method: 'POST', headers: { origin: 'https://evil.example' }, body: '{}' })).status, 403);
});

test('cleanDoc：不接受 javascript: 連結、限制長度、物種代稱格式', () => {
  assert.equal(cleanDoc('news', { title: 't', date: '2026-01-01', link: 'javascript:alert(1)' }).link, '');
  assert.equal(cleanDoc('news', { title: 'x'.repeat(500), date: '2026-01-01' }).title.length, 80);
  assert.throws(() => cleanDoc('species', { slug: 'Bad Slug', name: 'a', scientificName: 'b' }));
});

test('Firestore 欄位編碼與服務帳戶流程（模擬）', async () => {
  const o = { a: 'x', n: 3, f: 1.5, b: true, arr: [1, 'y'], m: { k: 'v' }, createdAt: '2026-12-15T00:00:00.000Z' };
  const enc = encodeFields(o);
  assert.ok('timestampValue' in enc.createdAt);
  assert.deepEqual(decodeFields(enc), o);
  const { privateKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const pk = Buffer.from(await crypto.subtle.exportKey('pkcs8', privateKey)).toString('base64');
  const sa = { client_email: 'svc@p.iam.gserviceaccount.com', private_key_id: 'k', private_key: `-----BEGIN PRIVATE KEY-----\n${pk}\n-----END PRIVATE KEY-----\n` };
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push([init.method || 'GET', url]);
    if (url.includes('oauth2')) return new Response(JSON.stringify({ access_token: 'T', expires_in: 3600 }));
    if (init.method === 'PATCH') return new Response('{}');
    return new Response(JSON.stringify({ name: 'projects/p/databases/(default)/documents/products/a1', fields: encodeFields({ name: '甲' }) }));
  };
  _resetTokenCache();
  const fs = firestoreStore({ projectId: 'p', serviceAccount: sa, fetchImpl });
  assert.equal((await fs.get('products', 'a1')).name, '甲');
  await fs.patch('products', 'a1', { published: true });
  assert.match(calls.at(-1)[1], /updateMask\.fieldPaths=/);
  assert.equal(calls.filter((c) => c[1].includes('oauth2')).length, 1, '權杖會快取');
});

test('Firebase ID Token 驗簽（自建金鑰模擬 Google）', async () => {
  const { privateKey, publicKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', publicKey);
  _setJwks([{ ...jwk, kid: 'k1' }]);
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const make = async (claims) => {
    const data = b64({ alg: 'RS256', kid: 'k1' }) + '.' + b64(claims);
    const sig = Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, new TextEncoder().encode(data))).toString('base64url');
    return data + '.' + sig;
  };
  const good = { aud: 'jijia2026', iss: 'https://securetoken.google.com/jijia2026', sub: 'u1', iat: now, exp: now + 3600, auth_time: now, email: 'a@b' };
  assert.equal((await verifyFirebaseIdToken(await make(good), 'jijia2026')).uid, 'u1');
  await assert.rejects(verifyFirebaseIdToken(await make({ ...good, aud: 'other' }), 'jijia2026'));
  await assert.rejects(verifyFirebaseIdToken(await make({ ...good, exp: now - 10 }), 'jijia2026'));
  const t = await make(good);
  await assert.rejects(verifyFirebaseIdToken(t.slice(0, -4) + 'AAAA', 'jijia2026'));
});

test('匯出與還原（試跑不寫入）', async () => {
  const { adm, store } = setup();
  const backup = await (await adm('/api/admin/export')).json();
  assert.equal(backup.data.members.length, 3);
  await store.del('members', 'lulu');
  const dry = await (await adm('/api/admin/import', { method: 'POST', body: JSON.stringify({ data: backup, dryRun: true }) })).json();
  assert.equal(dry.summary.members, 3);
  assert.equal(await store.get('members', 'lulu'), null);
  await adm('/api/admin/import', { method: 'POST', body: JSON.stringify({ data: backup }) });
  assert.equal((await store.get('members', 'lulu')).photos.length, 4);
});

test('預覽權杖需要足夠長的密鑰', async () => {
  await assert.rejects(signPreview('short', 'u'));
});

test('舊資料只有 published 欄位時沿用原本的公開狀態', () => {
  assert.equal(isPublic('products', { name: '舊商品', published: true }), true);
  assert.equal(isPublic('products', { name: '舊草稿', published: false }), false);
  assert.equal(isPublic('products', { name: '新草稿', published: true, visible: true, reviewed: false }), false);
});

test('舊資料的譯文與圖片欄位沿用', () => {
  const d = { id: 'x', name: '甲', published: true, imageUrl: 'tank.jpg', translations: { en: { name: 'A' } } };
  const o = project('products', d, 'en');
  assert.equal(o.name, 'A');
  assert.equal(o.images[0].src, '/assets/products/tank.jpg');
  assert.equal((project('products', { ...d, imageUrl: 'javascript:alert(1)' }, 'zh').images || []).length, 0);
});
