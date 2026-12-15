const mod_schema=(()=>{
// 資料結構定義：伺服器端驗證與後台表單共用。
// type: text | textarea | number | bool | select | date | datetime | url | tags | media | sources | photos
// i18n: true 代表這個欄位有英文、日文翻譯（存在 translations.en / translations.ja）

const LANGS = ['zh', 'en', 'ja'];
const LANG_LABEL = { zh: '繁體中文', en: 'English', ja: '日本語' };

// 每一筆可發布的內容都有這組欄位（發布流程）
const WORKFLOW = [
  { key: 'visible', type: 'bool', label: '顯示', hint: '勾選＝要在網站上顯示' },
  { key: 'reviewed', type: 'bool', label: '已審核', hint: '確認內容與法規用語後勾選；「顯示」與「已審核」都勾選才會公開' },
  { key: 'publishAt', type: 'datetime', label: '排程上架時間', hint: '留空＝立即' },
  { key: 'unpublishAt', type: 'datetime', label: '排程下架時間', hint: '留空＝不下架' },
];

const PRODUCT_STATUSES = ['', '供應中', '洽詢中', '暫無供應'];
const SERVICE_STATUSES = ['已啟用', '洽詢中', '規劃中', '暫停'];
const SITE_STATES = ['籌備中', '已開幕', '暫停營業'];

const COLLECTIONS = {
  products: {
    label: '商品與類別',
    title: 'name',
    order: (a, b) => (a.order ?? 9999) - (b.order ?? 9999),
    fields: [
      { key: 'name', type: 'text', label: '名稱', max: 60, required: true, i18n: true },
      { key: 'code', type: 'text', label: '編號', max: 20 },
      { key: 'floor', type: 'select', label: '樓層', options: ['1F', '2F'], required: true },
      { key: 'category', type: 'text', label: '類別', max: 30, i18n: true },
      { key: 'brand', type: 'text', label: '品牌', max: 40, i18n: true },
      { key: 'summary', type: 'textarea', label: '簡介', max: 200, i18n: true, hint: '卡片上的一兩句說明，不寫療效或保證' },
      { key: 'spec', type: 'text', label: '規格', max: 80, i18n: true },
      { key: 'species', type: 'text', label: '適用物種', max: 80, i18n: true },
      { key: 'status', type: 'select', label: '供應狀態', options: PRODUCT_STATUSES },
      { key: 'price', type: 'text', label: '價格（選填）', max: 30 },
      { key: 'notice', type: 'textarea', label: '注意事項', max: 400, i18n: true },
      { key: 'images', type: 'media', label: '圖片', max: 4 },
      { key: 'featured', type: 'bool', label: '首頁精選' },
      { key: 'inquirable', type: 'bool', label: '可加入詢問清單', hint: '藥品與受限制品項不可勾選；系統也會自動擋下' },
      { key: 'order', type: 'number', label: '排序', hint: '數字小的排前面' },
    ],
  },
  news: {
    label: '最新消息',
    title: 'title',
    order: (a, b) => (b.pinned === true) - (a.pinned === true) || String(b.date).localeCompare(String(a.date)),
    fields: [
      { key: 'title', type: 'text', label: '標題', max: 80, required: true, i18n: true },
      { key: 'date', type: 'date', label: '日期', required: true },
      { key: 'body', type: 'textarea', label: '內容', max: 4000, i18n: true, rows: 8 },
      { key: 'images', type: 'media', label: '圖片', max: 4 },
      { key: 'link', type: 'url', label: '相關連結（https）' },
      { key: 'pinned', type: 'bool', label: '置頂' },
    ],
  },
  species: {
    label: '生態圖鑑',
    title: 'name',
    order: (a, b) => (a.order ?? 9999) - (b.order ?? 9999) || String(a.scientificName).localeCompare(String(b.scientificName)),
    fields: [
      { key: 'slug', type: 'text', label: '網址代稱（英數與連字號）', max: 60, required: true, pattern: '^[a-z0-9-]+$' },
      { key: 'name', type: 'text', label: '中文名稱', max: 40, required: true, i18n: true },
      { key: 'scientificName', type: 'text', label: '學名', max: 80, required: true },
      { key: 'group', type: 'select', label: '分類群', options: ['爬蟲類', '兩棲類', '節肢動物', '魚類', '刺胞動物', '其他'] },
      { key: 'family', type: 'text', label: '科名', max: 80, i18n: true },
      { key: 'intro', type: 'textarea', label: '簡介', max: 600, i18n: true, rows: 4 },
      { key: 'origin', type: 'textarea', label: '原生分布', max: 300, i18n: true },
      { key: 'habitat', type: 'textarea', label: '棲地與環境', max: 400, i18n: true },
      { key: 'diet', type: 'textarea', label: '食性', max: 300, i18n: true },
      { key: 'size', type: 'text', label: '成體大小', max: 160, i18n: true },
      { key: 'behavior', type: 'textarea', label: '習性', max: 600, i18n: true },
      { key: 'conservation', type: 'text', label: '保育狀態（IUCN／CITES）', max: 200, i18n: true },
      { key: 'images', type: 'media', label: '圖片', max: 6 },
      { key: 'sources', type: 'sources', label: '資料來源', required: true, hint: '至少一筆可查證的來源；沒有來源不能審核通過' },
      { key: 'order', type: 'number', label: '排序' },
    ],
  },
  members: {
    label: '吉佳成員',
    title: 'name',
    order: (a, b) => (a.order ?? 9999) - (b.order ?? 9999),
    fields: [
      { key: 'slug', type: 'text', label: '代稱', max: 30, required: true, pattern: '^[a-z0-9-]+$' },
      { key: 'name', type: 'text', label: '名字', max: 20, required: true, i18n: true },
      { key: 'role', type: 'text', label: '職稱', max: 20, i18n: true },
      { key: 'intro', type: 'textarea', label: '介紹', max: 400, i18n: true },
      { key: 'photos', type: 'photos', label: '照片（只放這位成員自己的照片）', max: 20 },
      { key: 'autoplay', type: 'bool', label: '自動輪播' },
      { key: 'order', type: 'number', label: '排序' },
    ],
  },
};

// 網站設定（settings/site.values）；沿用現行站的中文鍵名，舊站可以繼續讀
const SITE_FIELDS = [
  { group: '營業', key: '營業狀態', type: 'select', options: SITE_STATES },
  { group: '營業', key: '預計開幕日', type: 'text', max: 40 },
  { group: '營業', key: '全站公告', type: 'text', max: 120, i18n: true },
  { group: '營業', key: '營業時間', type: 'text', max: 60, i18n: true },
  { group: '營業', key: '藥師服務時段', type: 'text', max: 80, i18n: true },
  { group: '營業', key: '二樓開放時段', type: 'text', max: 80, i18n: true },
  { group: '聯絡', key: '電話', type: 'text', max: 20 },
  { group: '聯絡', key: '地址', type: 'text', max: 80 },
  { group: '聯絡', key: '交通方式', type: 'textarea', max: 400, i18n: true },
  { group: '聯絡', key: 'LINE ID', type: 'text', max: 40, hint: '官方帳號 ID，例如 @jijia（開通後填寫，用於帶入詢問清單）' },
  { group: '聯絡', key: 'LINE連結', type: 'url' },
  { group: '聯絡', key: 'Instagram連結', type: 'url' },
  { group: '聯絡', key: 'Threads連結', type: 'url' },
  { group: '聯絡', key: 'Facebook連結', type: 'url' },
  { group: '主體', key: '一樓經營主體', type: 'text', max: 60 },
  { group: '主體', key: '二樓經營主體', type: 'text', max: 60 },
  { group: '一樓服務狀態', key: '處方箋與慢箋', type: 'select', options: SERVICE_STATUSES },
  { group: '一樓服務狀態', key: '用藥諮詢', type: 'select', options: SERVICE_STATUSES },
  { group: '一樓服務狀態', key: '保健食品', type: 'select', options: SERVICE_STATUSES },
  { group: '一樓服務狀態', key: '居家醫材', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '特寵寄宿', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '飼養設備與耗材', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '生態造景', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '生物標本', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '參觀預約', type: 'select', options: SERVICE_STATUSES },
];
const SERVICES_1F = ['處方箋與慢箋', '用藥諮詢', '保健食品', '居家醫材'];
const SERVICES_2F = ['特寵寄宿', '飼養設備與耗材', '生態造景', '生物標本', '參觀預約'];

// 現行站 config.js 的預設值（後台沒填時使用，和舊站一致）
const SITE_DEFAULTS = {
  '營業狀態': '籌備中', '營業時間': '09:00–22:00', '電話': '0972-960-069', '地址': '臺北市士林區中山北路六段746號',
  'Instagram連結': 'https://www.instagram.com/jijia_pharmacy_1110/', 'Threads連結': 'https://www.threads.net/@jijia_pharmacy_1110',
  '處方箋與慢箋': '規劃中', '用藥諮詢': '規劃中', '保健食品': '規劃中', '居家醫材': '規劃中', '特寵寄宿': '規劃中',
  '飼養設備與耗材': '規劃中', '生態造景': '規劃中', '生物標本': '規劃中', '參觀預約': '規劃中',
};

// 首頁設定（settings/home）
const HOME_FIELDS = [
  { key: 'lede', type: 'textarea', label: '主視覺下方的一段說明（選填，留空用預設文案）', max: 160, i18n: true },
  { key: 'showFloors', type: 'bool', label: '顯示「一樓與二樓」' },
  { key: 'showMembers', type: 'bool', label: '顯示「吉佳成員」' },
  { key: 'showZukan', type: 'bool', label: '顯示「生態圖鑑」精選' },
  { key: 'showProducts', type: 'bool', label: '顯示「精選商品」' },
  { key: 'showNews', type: 'bool', label: '顯示「最新消息」' },
];
const HOME_DEFAULTS = { showFloors: true, showMembers: true, showZukan: true, showProducts: true, showNews: true };

const INQUIRY_TYPES = ['寄宿', '商品', '造景與標本', '參觀', '其他'];
const INQUIRY_STATUSES = ['new', 'doing', 'replied', 'closed'];

return {LANGS,LANG_LABEL,WORKFLOW,PRODUCT_STATUSES,SERVICE_STATUSES,SITE_STATES,COLLECTIONS,SITE_FIELDS,SERVICES_1F,SERVICES_2F,SITE_DEFAULTS,HOME_FIELDS,HOME_DEFAULTS,INQUIRY_TYPES,INQUIRY_STATUSES};})();
const mod_store=(()=>{
// 資料存取介面：list / get / put / patch / del
// - kvStore：Cloudflare KV（本機開發、預覽環境）
// - memoryStore：測試
// - webStore：瀏覽器 localStorage（只用於離線展示版，資料標示為開發測試資料）
// - firestoreStore：正式環境，見 firestore.js

const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(b, (x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
};
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const validId = (id) => typeof id === 'string' && ID_RE.test(id);

function keyed(raw) {
  // raw: { get(k), set(k,v), remove(k), keys(prefix) } 皆可為 async
  return {
    kind: raw.kind,
    async list(col) {
      const keys = await raw.keys(col + '/');
      const out = [];
      for (const k of keys) { const v = await raw.get(k); if (v) out.push({ ...JSON.parse(v), id: k.slice(col.length + 1) }); }
      return out;
    },
    async get(col, id) {
      if (!validId(id)) return null;
      const v = await raw.get(`${col}/${id}`);
      return v ? { ...JSON.parse(v), id } : null;
    },
    async put(col, id, doc) {
      id = id || newId();
      if (!validId(id)) throw new Error('bad id');
      const { id: _drop, ...rest } = doc;
      await raw.set(`${col}/${id}`, JSON.stringify(rest));
      return id;
    },
    async patch(col, id, part) {
      const cur = (await this.get(col, id)) || {};
      const { id: _d, ...rest } = { ...cur, ...part };
      await raw.set(`${col}/${id}`, JSON.stringify(rest));
      return id;
    },
    async del(col, id) { if (validId(id)) await raw.remove(`${col}/${id}`); },
  };
}

function memoryStore(seed = {}) {
  const m = new Map();
  for (const [col, docs] of Object.entries(seed)) for (const d of docs) { const { id, ...r } = d; m.set(`${col}/${id}`, JSON.stringify(r)); }
  return keyed({ kind: 'memory', get: (k) => m.get(k), set: (k, v) => m.set(k, v), remove: (k) => m.delete(k), keys: (p) => [...m.keys()].filter((k) => k.startsWith(p)) });
}

function kvStore(kv) {
  return keyed({
    kind: 'kv',
    get: (k) => kv.get('db:' + k),
    set: (k, v) => kv.put('db:' + k, v),
    remove: (k) => kv.delete('db:' + k),
    async keys(p) {
      const out = []; let cursor;
      do { const r = await kv.list({ prefix: 'db:' + p, cursor }); out.push(...r.keys.map((x) => x.name.slice(3))); cursor = r.list_complete ? null : r.cursor; } while (cursor);
      return out;
    },
  });
}

function webStore(ls, ns = 'jijia-demo:') {
  return keyed({
    kind: 'web',
    get: (k) => ls.getItem(ns + k),
    set: (k, v) => ls.setItem(ns + k, v),
    remove: (k) => ls.removeItem(ns + k),
    keys: (p) => { const o = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(ns + p)) o.push(k.slice(ns.length)); } return o; },
  });
}

return {newId,validId,memoryStore,kvStore,webStore};})();
const mod_auth=(()=>{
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
const _setJwks = (keys) => { jwksCache = { keys, exp: Date.now() + 3600e3 }; };

async function verifyFirebaseIdToken(token, projectId, { fetchImpl = fetch, now = Date.now() / 1000 } = {}) {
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
async function signPreview(secret, uid, ttlSec = 1800, now = Date.now()) {
  if (!secret || secret.length < 32) throw new Error('PREVIEW_SECRET 未設定或太短（至少 32 字元）');
  const body = b64url(enc.encode(JSON.stringify({ u: uid, e: Math.floor(now / 1000) + ttlSec })));
  const sig = b64url(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body)));
  return body + '.' + sig;
}
async function verifyPreview(secret, token, now = Date.now()) {
  if (!secret || !token || typeof token !== 'string' || token.length > 400) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  let ok = false;
  try { ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), b64urlDecode(sig), enc.encode(body)); } catch { return null; }
  if (!ok) return null;
  const p = JSON.parse(new TextDecoder().decode(b64urlDecode(body)));
  return p.e > now / 1000 ? { uid: p.u } : null;
}

return {_setJwks,verifyFirebaseIdToken,signPreview,verifyPreview};})();
const mod_policy=(()=>{
// 公開規則與法規防呆（沿用現行站 core.js 的字詞與邏輯）
const { COLLECTIONS, LANGS } = mod_schema;

// 藥品／處方：不可列入商品目錄，也不可加入詢問清單
const DRUG_PATTERN = /(處方|成藥|西藥|指示藥|管制藥|藥品|藥物|醫師開立)/;
const DRUG_PATTERN_FOREIGN = /処方薬|医療用医薬品|一般用医薬品|医薬品|\b(prescription drugs?|prescription medicines?|OTC medicines?|OTC drugs?|over.the.counter (?:medicines?|drugs?))\b/i;
// 疑似醫療效能或誇大宣稱
const CLAIM_TERMS = ['治療', '治癒', '根治', '療效', '神效', '特效', '包治', '抗癌', '防癌',
  '降血壓', '降血糖', '降血脂', '降膽固醇', '三高', '消炎', '退燒', '保證有效', '100%有效'];
const CLAIM_FOREIGN = /治癒|根治|治療|がん予防|血圧を下げ|血糖値を下げ|必ず効く|\b(cures?|miracle cures?|guaranteed effective|prevents? cancer|lowers? (?:blood (?:pressure|sugar)|cholesterol))\b/i;

const findClaims = (text) => CLAIM_TERMS.filter((t) => String(text || '').includes(t));

const TEXT_KEYS = { products: ['name', 'category', 'brand', 'summary', 'spec', 'notice'], news: ['title', 'body'], species: ['name', 'intro', 'origin', 'habitat', 'diet', 'behavior'], members: ['name', 'role', 'intro'] };

/** 內容問題（不含顯示／審核開關）。有問題就不能公開。 */
function contentIssues(col, d) {
  const issues = [];
  const spec = COLLECTIONS[col];
  if (!spec) return issues;
  if (!String(d[spec.title] || '').trim()) issues.push('缺少' + (spec.fields.find((f) => f.key === spec.title)?.label || '名稱'));
  const keys = TEXT_KEYS[col] || [];
  const zh = keys.map((k) => d[k] || '').join('\n');
  if (col === 'products' && DRUG_PATTERN.test(`${d.category || ''} ${d.name || ''}`)) issues.push('類別／名稱含藥品相關字詞，不可列入商品目錄');
  const claims = findClaims(zh);
  if (claims.length) issues.push('文案含疑似醫療效能字詞：' + claims.join('、'));
  for (const lang of ['en', 'ja']) {
    const t = d.translations?.[lang];
    if (!t) continue;
    const label = lang === 'ja' ? '日文' : '英文';
    const words = keys.map((k) => t[k] || '').join(' ');
    if (col === 'products' && DRUG_PATTERN_FOREIGN.test(`${t.name || ''} ${t.category || ''}`)) issues.push(label + '類別／名稱含藥品相關字詞');
    if (findClaims(words).length || CLAIM_FOREIGN.test(words)) issues.push(label + '文案含疑似醫療效能字詞');
  }
  if (col === 'species' && !(Array.isArray(d.sources) && d.sources.some((s) => s && /^https:\/\//.test(s.url || '')))) issues.push('沒有可查證的資料來源');
  return issues;
}

/** 這筆商品能不能加入詢問清單 */
function inquirable(d) {
  return d.inquirable !== false && !DRUG_PATTERN.test(`${d.category || ''} ${d.name || ''}`);
}

const t = (v) => (v ? Date.parse(v) : NaN);
// 舊資料（現行站建立、還沒有 visible／reviewed 欄位）沿用原本的 published 判斷，切換時不會讓已公開內容消失
const legacyFlags = (d) => (d.visible === undefined && d.reviewed === undefined ? { visible: d.published === true, reviewed: d.published === true } : { visible: d.visible === true, reviewed: d.reviewed === true });
/** 公開條件：顯示＝是、已審核＝是、未刪除、在排程時間內、沒有內容問題 */
function isPublic(col, d, now = Date.now()) {
  if (!d || d.deletedAt) return false;
  const f = legacyFlags(d);
  if (!f.visible || !f.reviewed) return false;
  const a = t(d.publishAt), b = t(d.unpublishAt);
  if (!Number.isNaN(a) && a > now) return false;
  if (!Number.isNaN(b) && b <= now) return false;
  return contentIssues(col, d).length === 0;
}

/** 現行站使用的 published 欄位：在切換前保持同步，舊站才能照常運作 */
const legacyPublished = (col, d, now) => isPublic(col, d, now);

/** 發布狀態文字（後台用） */
function stateOf(col, d, now = Date.now()) {
  if (d.deletedAt) return { key: 'deleted', label: '已刪除' };
  const f = legacyFlags(d);
  if (!f.visible) return { key: 'draft', label: '草稿' };
  if (!f.reviewed) return { key: 'review', label: '待審核' };
  if (contentIssues(col, d).length) return { key: 'blocked', label: '被防呆擋下' };
  const a = t(d.publishAt), b = t(d.unpublishAt);
  if (!Number.isNaN(a) && a > now) return { key: 'scheduled', label: '排程中' };
  if (!Number.isNaN(b) && b <= now) return { key: 'expired', label: '已下架' };
  return { key: 'live', label: '公開中' };
}

/**
 * 依語言輸出內容。翻譯必須「人工確認」(translations[lang].reviewed === true) 才會使用；
 * 否則回傳中文並標記 fallback，前台會顯示「此內容暫以中文顯示」。
 */
function localize(col, d, lang) {
  const spec = COLLECTIONS[col];
  const out = {};
  let fallback = false;
  const tr = lang !== 'zh' ? d.translations?.[lang] : null;
  // 現行站已公開的舊資料，譯文本來就在線上顯示，視為已確認
  const ok = tr && (tr.reviewed === true || (d.visible === undefined && d.reviewed === undefined && d.published === true));
  for (const f of spec.fields) {
    if (f.type === 'media' || f.type === 'photos' || f.type === 'sources') continue;
    let v = d[f.key];
    if (f.i18n && lang !== 'zh') {
      const tv = ok ? tr[f.key] : '';
      if (tv) v = tv; else if (v) fallback = true;
    }
    if (v !== undefined && v !== '') out[f.key] = v;
  }
  out.lang = fallback ? 'zh' : lang;
  out.fallback = fallback;
  return out;
}

/** 公開輸出：只留欄位白名單，不帶任何後台欄位 */
function project(col, d, lang) {
  const o = { id: d.id, ...localize(col, d, lang) };
  if (Array.isArray(d.images)) o.images = d.images.filter((m) => m && m.id).map((m) => ({ id: m.id, w: m.w, h: m.h, alt: m.alt?.[lang] || m.alt?.zh || '' }));
  if (col === 'members' && Array.isArray(d.photos)) o.photos = d.photos.filter((p) => p && (p.id || p.src)).map((p) => ({ id: p.id, src: p.src, w: p.w, h: p.h, alt: p.alt?.[lang] || p.alt?.zh || '' }));
  if (col === 'species' && Array.isArray(d.sources)) o.sources = d.sources.filter((s) => s && /^https:\/\//.test(s.url || '')).map((s) => ({ title: String(s.title || s.url).slice(0, 200), url: s.url }));
  if (col === 'products') o.inquirable = inquirable(d);
  // 現行站「圖片」欄（網址或 assets/products/ 檔名）
  if (col === 'products' && !(o.images || []).length && d.imageUrl) {
    const v = String(d.imageUrl).trim();
    const src = /^https:\/\/[^\s"'<>]+$/.test(v) ? v : /^[A-Za-z0-9_\-][A-Za-z0-9_\-./]*$/.test(v) && !v.includes('..') ? (v.startsWith('assets/') ? '/' + v : '/assets/products/' + v) : '';
    if (src) o.images = [{ src, alt: '' }];
  }
  if (col === 'members') o.autoplay = d.autoplay === true;
  return o;
}

/** 缺少的翻譯（後台多語系頁用） */
function missingTranslations(col, d) {
  const spec = COLLECTIONS[col];
  const keys = spec.fields.filter((f) => f.i18n && d[f.key]).map((f) => f.key);
  const out = {};
  for (const lang of LANGS.filter((l) => l !== 'zh')) {
    const tr = d.translations?.[lang] || {};
    const missing = keys.filter((k) => !tr[k]);
    out[lang] = { missing, reviewed: tr.reviewed === true };
  }
  return out;
}

return {DRUG_PATTERN,CLAIM_TERMS,findClaims,contentIssues,inquirable,isPublic,legacyPublished,stateOf,localize,project,missingTranslations};})();
const mod_firestore=(()=>{
// Firestore REST 介面（正式環境）。用服務帳戶金鑰換取存取權杖，在 Cloudflare 伺服器端執行。
// 金鑰放在 Cloudflare 的加密環境變數 FIREBASE_SERVICE_ACCOUNT，不會出現在前端程式碼。
const { validId, newId } = mod_store;

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = new TextEncoder();
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

function encodeValue(v, key = '') {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return /At$/.test(key) && ISO.test(v) ? { timestampValue: new Date(v).toISOString() } : { stringValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map((x) => encodeValue(x)) } };
  if (typeof v === 'object') return { mapValue: { fields: encodeFields(v) } };
  return { stringValue: String(v) };
}
function encodeFields(o) {
  const f = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) f[k] = encodeValue(v, k);
  return f;
}
function decodeValue(v) {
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
function decodeFields(f) { const o = {}; for (const [k, v] of Object.entries(f || {})) o[k] = decodeValue(v); return o; }

function pemToBuf(pem) {
  const b = atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''));
  return Uint8Array.from(b, (c) => c.charCodeAt(0)).buffer;
}

async function signServiceJwt(sa, now = Math.floor(Date.now() / 1000)) {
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

function firestoreStore({ projectId, serviceAccount, fetchImpl = fetch, base = 'https://firestore.googleapis.com/v1' }) {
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
const _resetTokenCache = () => { tokenCache = { token: '', exp: 0, email: '' }; };

return {encodeValue,encodeFields,decodeValue,decodeFields,signServiceJwt,firestoreStore,_resetTokenCache};})();
const mod_router=(()=>{
// 統一資料層：公開 API、洽詢 API、管理 API、圖片。
// Cloudflare Pages Functions 與離線展示版共用這支程式。
const { COLLECTIONS, SITE_FIELDS, SITE_DEFAULTS, HOME_FIELDS, HOME_DEFAULTS, INQUIRY_TYPES, INQUIRY_STATUSES, LANGS, WORKFLOW } = mod_schema;
const { isPublic, project, contentIssues, stateOf, inquirable, legacyPublished, missingTranslations } = mod_policy;
const { signPreview, verifyPreview } = mod_auth;
const { validId } = mod_store;

const CONTENT = Object.keys(COLLECTIONS); // products, news, species, members
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff', ...headers } });
const err = (status, message) => json({ error: message }, status, { 'cache-control': 'no-store' });
const PUBLIC_CACHE = 'public, max-age=0, s-maxage=60, stale-while-revalidate=60';
const NO_STORE = 'private, no-store';
const langOf = (u) => (LANGS.includes(u.searchParams.get('lang')) ? u.searchParams.get('lang') : 'zh');
const str = (v, max) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, max);

/* ---------- 輸入整理（伺服器端驗證，不信任前端） ---------- */
function cleanField(f, v) {
  switch (f.type) {
    case 'bool': return v === true;
    case 'number': { const n = Number(v); return Number.isFinite(n) ? n : null; }
    case 'select': return f.options.includes(v) ? v : (f.options[0] ?? '');
    case 'date': return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
    case 'datetime': return v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : '';
    case 'url': return /^https:\/\/[^\s"'<>]{1,500}$/i.test(v || '') ? v : '';
    case 'media': return (Array.isArray(v) ? v : []).slice(0, f.max || 6).filter((m) => m && validId(m.id)).map((m) => ({ id: m.id, w: Number(m.w) || 0, h: Number(m.h) || 0, alt: { zh: str(m.alt?.zh, 120), en: str(m.alt?.en, 120), ja: str(m.alt?.ja, 120) } }));
    case 'photos': return (Array.isArray(v) ? v : []).slice(0, f.max || 20).filter((p) => p && (validId(p.id) || /^\/?assets\/[A-Za-z0-9._\/-]+\.(jpe?g|png|webp)$/.test(p.src || ''))).map((p) => ({ ...(p.id ? { id: p.id } : { src: p.src }), w: Number(p.w) || 0, h: Number(p.h) || 0, alt: { zh: str(p.alt?.zh, 120), en: str(p.alt?.en, 120), ja: str(p.alt?.ja, 120) } }));
    case 'sources': return (Array.isArray(v) ? v : []).slice(0, 12).filter((s) => s && /^https:\/\/[^\s"'<>]{1,500}$/i.test(s.url || '')).map((s) => ({ title: str(s.title, 200), url: s.url, checkedAt: /^\d{4}-\d{2}-\d{2}$/.test(s.checkedAt || '') ? s.checkedAt : '' }));
    default: {
      const s = str(v, f.max || 400);
      if (f.pattern && s && !new RegExp(f.pattern).test(s)) throw new Error(`${f.label} 格式不正確`);
      return s;
    }
  }
}
function cleanDoc(col, input) {
  const spec = COLLECTIONS[col];
  const out = {};
  for (const f of [...spec.fields, ...WORKFLOW]) out[f.key] = cleanField(f, input[f.key]);
  for (const f of spec.fields) if (f.required && (out[f.key] === '' || out[f.key] == null || (Array.isArray(out[f.key]) && !out[f.key].length)) && f.type !== 'sources') throw new Error(`請填寫「${f.label}」`);
  const tr = {};
  for (const lang of ['en', 'ja']) {
    const src = input.translations?.[lang] || {};
    const t = {};
    for (const f of spec.fields.filter((x) => x.i18n)) { const v = str(src[f.key], f.max || 400); if (v) t[f.key] = v; }
    t.reviewed = src.reviewed === true;
    tr[lang] = t;
  }
  out.translations = tr;
  if (col === 'products' && !inquirable({ ...out, inquirable: true })) out.inquirable = false;
  return out;
}
function cleanSettings(fields, input, base = {}) {
  const values = { ...base };
  for (const f of fields) if (f.key in input) values[f.key] = f.type === 'bool' ? input[f.key] === true : cleanField({ ...f, label: f.key, max: f.max || 400 }, input[f.key]);
  return values;
}

/* ---------- 主程式 ---------- */
function createApp(opts) {
  const { store, verifyIdToken, previewSecret = '', rate, turnstileSecret = '', fetchImpl = fetch, allowedOrigins = [], now = () => Date.now(), demoAuth = null } = opts;

  async function admin(req) {
    const h = req.headers.get('authorization') || '';
    const tok = h.startsWith('Bearer ') ? h.slice(7) : '';
    if (!tok) return null;
    let user = null;
    try { user = demoAuth ? await demoAuth(tok) : await verifyIdToken(tok); } catch { return null; }
    if (!user) return null;
    const rec = await store.get('admins', user.uid);
    if (!rec) return null;
    return { ...user, role: rec.role || 'owner' };
  }
  async function previewOf(req, u) {
    const tok = req.headers.get('x-preview-token') || u.searchParams.get('pt');
    return tok ? verifyPreview(previewSecret, tok, now()) : null;
  }
  async function settings() {
    const site = (await store.get('settings', 'site')) || {};
    const home = (await store.get('settings', 'home')) || {};
    return { site, values: { ...SITE_DEFAULTS, ...(site.values || {}) }, home: { ...HOME_DEFAULTS, ...(home.values || {}) }, homeDoc: home };
  }
  function publicSettings(s, lang) {
    const out = {};
    let fallback = false;
    const tr = s.site.translations?.[lang];
    for (const f of SITE_FIELDS) {
      let v = s.values[f.key];
      if (f.i18n && lang !== 'zh') { const tv = tr?.reviewed === true ? tr[f.key] : ''; if (tv) v = tv; else if (v) fallback = true; }
      if (v !== undefined && v !== '') out[f.key] = v;
    }
    const htr = s.homeDoc.translations?.[lang];
    const home = { ...s.home };
    if (lang !== 'zh') { home.lede = htr?.reviewed === true && htr.lede ? htr.lede : ''; }
    return { values: out, home, fallback };
  }
  async function publicList(col, lang, preview) {
    const t = now();
    const all = await store.list(col);
    return all.filter((d) => !d.deletedAt && (preview ? true : isPublic(col, d, t))).sort(COLLECTIONS[col].order)
      .map((d) => {
        const o = project(col, d, lang);
        if (col === 'products' && d.hasImage === true && !(d.images || []).length) o.images = [{ id: 'p-' + d.id, alt: '' }];
        if (preview) o._state = stateOf(col, d, t);
        return o;
      });
  }

  async function publicRoute(req, u, path) {
    const lang = langOf(u);
    const pv = await previewOf(req, u);
    const preview = !!pv;
    const cache = preview ? NO_STORE : PUBLIC_CACHE;
    const [, , , what, id] = path.split('/'); // /api/public/<what>/<id>
    if (what === 'bootstrap') {
      const s = await settings();
      const ps = publicSettings(s, lang);
      const [members, products, news, species] = await Promise.all([publicList('members', lang, preview), publicList('products', lang, preview), publicList('news', lang, preview), publicList('species', lang, preview)]);
      return json({ preview, lang, settings: ps.values, home: ps.home, settingsFallback: ps.fallback, members,
        featured: products.filter((p) => p.featured === true).slice(0, 6), news: news.slice(0, 3), species: species.slice(0, 4), counts: { products: products.length, species: species.length, news: news.length } }, 200, { 'cache-control': cache });
    }
    if (['products', 'news', 'species', 'members'].includes(what)) {
      let list = await publicList(what, lang, preview);
      if (what === 'products' && ['1F', '2F'].includes(u.searchParams.get('floor'))) list = list.filter((p) => p.floor === u.searchParams.get('floor'));
      if (id) {
        const item = list.find((x) => x.id === id || (x.slug && x.slug === id));
        return item ? json({ preview, item }, 200, { 'cache-control': cache }) : err(404, 'not found');
      }
      return json({ preview, items: list }, 200, { 'cache-control': cache });
    }
    return err(404, 'not found');
  }

  async function media(req, u, id) {
    if (id.startsWith('p-')) {
      const pid = id.slice(2);
      const [p, img] = await Promise.all([store.get('products', pid), store.get('productImages', pid)]);
      const pv = await previewOf(req, u);
      if (!p || !img || !(pv || isPublic('products', p, now()))) return err(404, 'not found');
      return dataUrlResponse(img.data, !!pv);
    }
    const m = await store.get('media', id);
    if (!m || m.deletedAt) return err(404, 'not found');
    return dataUrlResponse(m.data, false);
  }
  function dataUrlResponse(dataUrl, priv) {
    const mm = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
    if (!mm) return err(404, 'not found');
    const bin = Uint8Array.from(atob(mm[2]), (c) => c.charCodeAt(0));
    return new Response(bin, { headers: { 'content-type': mm[1], 'cache-control': priv ? NO_STORE : 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  }

  async function inquiry(req) {
    const ip = req.headers.get('cf-connecting-ip') || 'local';
    if (rate && !(await rate.hit('inq:' + ip, 5, 600))) return err(429, '送出太多次了，請稍候 10 分鐘再試，或直接來電。');
    let b;
    try { b = await req.json(); } catch { return err(400, '格式錯誤'); }
    if (b.website) return json({ ok: true }); // 機器人陷阱欄位
    if (turnstileSecret) {
      const fd = new FormData(); fd.append('secret', turnstileSecret); fd.append('response', String(b.turnstile || '')); fd.append('remoteip', ip);
      const v = await (await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd })).json().catch(() => ({}));
      if (!v.success) return err(400, '驗證未通過，請重新整理後再試。');
    }
    const e = [];
    if (!INQUIRY_TYPES.includes(b.type)) e.push('請選擇洽詢類型。');
    const contact = str(b.contact, 81), message = str(b.message, 2001), name = str(b.name, 41);
    if (!contact) e.push('請填寫聯絡方式，我們才能回覆你。'); else if (contact.length < 4) e.push('請留下完整的聯絡方式。'); else if (contact.length > 80) e.push('聯絡方式請在 80 字以內。');
    if (!message) e.push('請填寫洽詢內容。'); else if (message.length > 2000) e.push('洽詢內容請在 2000 字以內。');
    if (name.length > 40) e.push('稱呼請在 40 字以內。');
    if (b.consent !== true) e.push('請先勾選同意個人資料使用說明。');
    // 詢問清單：只接受目前公開、可詢問的商品；藥品與受限制品項一律拒絕
    let items = [];
    if (Array.isArray(b.items) && b.items.length) {
      if (b.items.length > 30) e.push('詢問清單最多 30 項。');
      const t = now();
      for (const it of b.items.slice(0, 30)) {
        const p = validId(it?.id) ? await store.get('products', it.id) : null;
        if (!p || !isPublic('products', p, t) || !inquirable(p)) { e.push('清單中有無法詢問的品項，請重新整理清單。'); break; }
        items.push({ id: p.id, name: p.name, qty: Math.max(1, Math.min(99, Number(it.qty) || 1)) });
      }
    }
    if (e.length) return err(400, e.join('\n'));
    const item = items.length ? items.map((x) => `${x.name}×${x.qty}`).join('、').slice(0, 120) : str(b.item, 120);
    const doc = { type: b.type, name, contact, message, item, items, lang: LANGS.includes(b.lang) ? b.lang : 'zh', consent: true, status: 'new', createdAt: new Date(now()).toISOString() };
    await store.put('inquiries', null, doc);
    // 注意：送出成功＝已存進後台。LINE 推播由 Firebase 雲端函式（notifyInquiry）在資料寫入後另外處理。
    return json({ ok: true }, 201, { 'cache-control': 'no-store' });
  }

  async function revision(user, col, id, action, before, after) {
    const strip = (d) => (d ? JSON.stringify(d).slice(0, 200000) : '');
    await store.put('revisions', null, { col, docId: id, action, uid: user.uid, email: user.email, at: new Date(now()).toISOString(), before: strip(before), after: strip(after) });
  }

  async function adminRoute(req, u, path, user) {
    const seg = path.split('/').slice(3); // after /api/admin/
    const [a, b, c] = seg;
    const m = req.method;
    const body = async () => { try { return await req.json(); } catch { throw new Error('格式錯誤'); } };
    if (a === 'me') return json({ uid: user.uid, email: user.email, role: user.role });
    if (a === 'dashboard') {
      const t = now();
      const out = { inquiries: { new: 0, doing: 0 }, content: {}, translations: 0 };
      for (const q of await store.list('inquiries')) if (q.status === 'new' || q.status === 'doing') out.inquiries[q.status]++;
      for (const col of CONTENT) {
        const counts = {};
        for (const d of await store.list(col)) {
          const s = stateOf(col, d, t).key; counts[s] = (counts[s] || 0) + 1;
          if (!d.deletedAt) { const mt = missingTranslations(col, d); if (mt.en.missing.length || mt.ja.missing.length) out.translations++; }
        }
        out.content[col] = counts;
      }
      out.recent = (await store.list('revisions')).sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, 8).map(({ before, after, ...r }) => r);
      return json(out);
    }
    if (a === 'preview-token' && m === 'POST') {
      try { return json({ token: await signPreview(previewSecret, user.uid, 1800, now()), expiresIn: 1800 }); } catch (e) { return err(500, "設定尚未完成"); }
    }
    if (a === 'settings' && ['site', 'home'].includes(b)) {
      const cur = (await store.get('settings', b)) || {};
      if (m === 'GET') return json({ values: { ...(b === 'site' ? SITE_DEFAULTS : HOME_DEFAULTS), ...(cur.values || {}) }, translations: cur.translations || {}, updatedAt: cur.updatedAt || '' });
      if (m === 'PUT') {
        const inb = await body();
        const fields = b === 'site' ? SITE_FIELDS : HOME_FIELDS;
        const values = cleanSettings(fields, inb.values || {}, cur.values || {});
        const translations = {};
        for (const lang of ['en', 'ja']) {
          const src = inb.translations?.[lang] || {}; const t = { reviewed: src.reviewed === true };
          for (const f of fields.filter((x) => x.i18n)) { const v = str(src[f.key], f.max || 400); if (v) t[f.key] = v; }
          translations[lang] = t;
        }
        const next = { values, translations, updatedAt: new Date(now()).toISOString() };
        await store.put('settings', b, next);
        await revision(user, 'settings', b, 'update', cur, next);
        return json({ ok: true });
      }
    }
    if (a === 'media' && m === 'POST') {
      const inb = await body();
      if (!/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(inb.data || '') || inb.data.length > 900000) return err(400, '圖片格式不支援或太大（請先在後台壓縮，上限約 650KB）');
      const id = await store.put('media', null, { data: inb.data, w: Number(inb.w) || 0, h: Number(inb.h) || 0, createdAt: new Date(now()).toISOString(), uid: user.uid });
      return json({ id }, 201);
    }
    if (a === 'export' && m === 'GET') {
      const out = { exportedAt: new Date(now()).toISOString(), version: 2, data: {} };
      for (const col of [...CONTENT, 'settings', 'inquiries', 'media', 'productImages']) out.data[col] = await store.list(col);
      return json(out, 200, { 'content-disposition': `attachment; filename="jijia-backup-${out.exportedAt.slice(0, 10)}.json"`, 'cache-control': 'no-store' });
    }
    if (a === 'import' && m === 'POST') {
      const inb = await body();
      const data = inb.data?.data || {};
      const summary = {};
      for (const col of [...CONTENT, 'settings', 'media', 'productImages']) {
        const docs = Array.isArray(data[col]) ? data[col] : [];
        summary[col] = docs.filter((d) => validId(d.id)).length;
        if (!inb.dryRun) for (const d of docs) if (validId(d.id)) {
          const before = await store.get(col, d.id);
          const clean = CONTENT.includes(col) ? { ...cleanDoc(col, d), createdAt: d.createdAt || '', updatedAt: new Date(now()).toISOString(), ...(col === 'products' || col === 'news' ? { published: legacyPublished(col, cleanDoc(col, d), now()) } : {}) } : d;
          await store.put(col, d.id, clean);
          if (CONTENT.includes(col) || col === 'settings') await revision(user, col, d.id, 'restore', before, clean);
        }
      }
      return json({ ok: true, dryRun: !!inb.dryRun, summary });
    }
    if (a === 'inquiries') {
      if (m === 'GET' && !b) return json({ items: (await store.list('inquiries')).sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt))).slice(0, 300) });
      if (m === 'PATCH' && b) {
        const inb = await body(); const cur = await store.get('inquiries', b);
        if (!cur) return err(404, 'not found');
        await store.patch('inquiries', b, { status: INQUIRY_STATUSES.includes(inb.status) ? inb.status : cur.status, note: str(inb.note, 1000), updatedAt: new Date(now()).toISOString() });
        return json({ ok: true });
      }
      if (m === 'DELETE' && b) { await store.del('inquiries', b); return json({ ok: true }); }
    }
    if (a === 'revisions' && m === 'GET') {
      let list = (await store.list('revisions')).sort((x, y) => String(y.at).localeCompare(String(x.at)));
      if (u.searchParams.get('col')) list = list.filter((r) => r.col === u.searchParams.get('col') && (!u.searchParams.get('id') || r.docId === u.searchParams.get('id')));
      return json({ items: list.slice(0, 100) });
    }
    if (CONTENT.includes(a)) {
      const col = a;
      if (m === 'GET' && !b) {
        const t = now();
        const items = (await store.list(col)).sort(COLLECTIONS[col].order).map((d) => ({ ...d, _state: stateOf(col, d, t), _issues: contentIssues(col, d), _missing: missingTranslations(col, d) }));
        return json({ items });
      }
      if (m === 'GET' && b) { const d = await store.get(col, b); return d ? json({ item: { ...d, _issues: contentIssues(col, d) } }) : err(404, 'not found'); }
      if (m === 'PUT' && b) {
        let doc;
        try { doc = cleanDoc(col, await body()); } catch (e) { return err(400, e.message); }
        const id = b === 'new' ? null : b;
        if (id && !validId(id)) return err(400, 'bad id');
        const before = id ? await store.get(col, id) : null;
        if (col === 'species' || col === 'members') {
          const dup = (await store.list(col)).find((x) => x.slug === doc.slug && x.id !== id && !x.deletedAt);
          if (dup) return err(400, '網址代稱已被使用');
        }
        const issues = contentIssues(col, doc);
        if (doc.visible && doc.reviewed && issues.length) return err(400, '無法公開，請先修改：\n' + issues.join('\n') + '\n（或取消勾選「已審核」先存成待審核）');
        const t = now();
        const full = { ...doc, createdAt: before?.createdAt || new Date(t).toISOString(), updatedAt: new Date(t).toISOString(), updatedBy: user.email || user.uid };
        if (col === 'products' || col === 'news') full.published = legacyPublished(col, full, t); // 現行站相容
        if (col === 'products' && before?.hasImage) full.hasImage = true;
        const saved = await store.put(col, id, full);
        if (col === 'products' && before?.hasImage) { const img = await store.get('productImages', saved); if (img) await store.patch('productImages', saved, { published: full.published }); }
        await revision(user, col, saved, before ? 'update' : 'create', before, full);
        return json({ ok: true, id: saved, state: stateOf(col, full, t) });
      }
      if (m === 'DELETE' && b) {
        const before = await store.get(col, b); if (!before) return err(404, 'not found');
        const patch = { deletedAt: new Date(now()).toISOString(), visible: false, ...(col === 'products' || col === 'news' ? { published: false } : {}) };
        await store.patch(col, b, patch);
        await revision(user, col, b, 'delete', before, { ...before, ...patch });
        return json({ ok: true });
      }
      if (m === 'POST' && b && c === 'restore') {
        const before = await store.get(col, b); if (!before) return err(404, 'not found');
        await store.patch(col, b, { deletedAt: '' });
        await revision(user, col, b, 'undelete', before, { ...before, deletedAt: '' });
        return json({ ok: true });
      }
      if (m === 'POST' && b && c === 'revert') {
        const inb = await body(); const r = validId(inb.revision) ? await store.get('revisions', inb.revision) : null;
        if (!r || r.col !== col || r.docId !== b || !r.before) return err(400, '找不到這筆修改紀錄');
        const before = await store.get(col, b); const old = JSON.parse(r.before);
        const doc = { ...cleanDoc(col, old), createdAt: old.createdAt || '', updatedAt: new Date(now()).toISOString(), updatedBy: user.email || user.uid };
        doc.reviewed = false; // 還原後需要重新審核
        if (col === 'products' || col === 'news') doc.published = false;
        await store.put(col, b, doc);
        await revision(user, col, b, 'revert', before, doc);
        return json({ ok: true });
      }
    }
    return err(404, 'not found');
  }

  return async function handle(req) {
    const u = new URL(req.url);
    const path = u.pathname.replace(/\/+$/, '');
    const origin = req.headers.get('origin');
    const cors = origin && allowedOrigins.includes(origin) ? { 'access-control-allow-origin': origin, vary: 'origin', 'access-control-allow-headers': 'authorization, content-type, x-preview-token', 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE' } : {};
    const withCors = (r) => { for (const [k, v] of Object.entries(cors)) r.headers.set(k, v); return r; };
    try {
      if (req.method === 'OPTIONS') return withCors(new Response(null, { status: 204 }));
      if (path.startsWith('/media/') && req.method === 'GET') return media(req, u, path.slice(7));
      if (path.startsWith('/api/public/') && req.method === 'GET') return withCors(await publicRoute(req, u, path));
      if (path === '/api/inquiry' && req.method === 'POST') {
        if (origin && origin !== u.origin && !allowedOrigins.includes(origin)) return err(403, 'origin');
        return withCors(await inquiry(req));
      }
      if (path.startsWith('/api/admin/')) {
        if (origin && origin !== u.origin && !allowedOrigins.includes(origin)) return err(403, 'origin');
        if (rate && !(await rate.hit('adm:' + (req.headers.get('cf-connecting-ip') || 'local'), 600, 600))) return err(429, 'too many requests');
        const user = await admin(req);
        if (!user) return withCors(err(401, '請先登入管理員帳號'));
        const r = await adminRoute(req, u, path, user);
        r.headers.set('cache-control', 'no-store');
        return withCors(r);
      }
      return err(404, 'not found');
    } catch (e) {
      return withCors(err(e.message === '格式錯誤' ? 400 : 500, e.message === '格式錯誤' ? e.message : '伺服器發生錯誤，請稍後再試'));
    }
  };
}

/* 簡易流量限制：KV 版與記憶體版 */
function kvRate(kv) {
  return { async hit(key, limit, win) { const b = Math.floor(Date.now() / 1000 / win); const k = `rl:${key}:${b}`; const n = Number((await kv.get(k)) || 0) + 1; await kv.put(k, String(n), { expirationTtl: Math.max(60, win * 2) }); return n <= limit; } };
}
function memoryRate() {
  const m = new Map();
  return { async hit(key, limit, win) { const b = Math.floor(Date.now() / 1000 / win); const k = `${key}:${b}`; const n = (m.get(k) || 0) + 1; m.set(k, n); return n <= limit; } };
}

return {cleanDoc,createApp,kvRate,memoryRate};})();
const mod_server=(()=>{
// 依 Cloudflare 環境變數組出 app（Pages Functions 使用）
const { createApp, kvRate, memoryRate } = mod_router;
const { kvStore } = mod_store;
const { firestoreStore } = mod_firestore;
const { verifyFirebaseIdToken } = mod_auth;

let cached = null;
function appFor(env) {
  const key = `${env.DATA_BACKEND}|${env.FIREBASE_PROJECT_ID}`;
  if (cached && cached.key === key) return cached.app;
  const backend = env.DATA_BACKEND || (env.FIREBASE_SERVICE_ACCOUNT ? 'firestore' : 'kv');
  let store;
  if (backend === 'firestore') {
    if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_SERVICE_ACCOUNT) throw new Error('缺少 FIREBASE_PROJECT_ID 或 FIREBASE_SERVICE_ACCOUNT');
    store = firestoreStore({ projectId: env.FIREBASE_PROJECT_ID, serviceAccount: env.FIREBASE_SERVICE_ACCOUNT });
  } else {
    if (!env.JIJIA_KV) throw new Error('缺少 JIJIA_KV（KV 綁定）');
    store = kvStore(env.JIJIA_KV);
  }
  const app = createApp({
    store,
    verifyIdToken: (t) => verifyFirebaseIdToken(t, env.FIREBASE_PROJECT_ID),
    previewSecret: env.PREVIEW_SECRET || '',
    turnstileSecret: env.TURNSTILE_SECRET || '',
    rate: env.JIJIA_KV ? kvRate(env.JIJIA_KV) : memoryRate(),
    allowedOrigins: String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  });
  cached = { key, app };
  return app;
}

/** 公開 GET 回應放進 Cloudflare 邊緣快取 60 秒 */
async function withEdgeCache(ctx, run) {
  const req = ctx.request;
  const cacheable = req.method === 'GET' && !req.headers.get('authorization') && !req.headers.get('x-preview-token') && !new URL(req.url).searchParams.get('pt');
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  if (cacheable && cache) { const hit = await cache.match(req); if (hit) return hit; }
  const res = await run();
  if (cacheable && cache && res.status === 200 && /s-maxage|immutable/.test(res.headers.get('cache-control') || '')) ctx.waitUntil(cache.put(req, res.clone()));
  return res;
}

return {appFor,withEdgeCache};})();

const SEED={"members":[{"visible":true,"reviewed":true,"publishAt":"","unpublishAt":"","createdAt":"2026-12-15T12:00:00.000Z","updatedAt":"2026-12-15T12:00:00.000Z","updatedBy":"seed","id":"jidu","slug":"jidu","name":"吉多","role":"董事長","order":10,"autoplay":true,"intro":"白色蓬鬆的毛、圓圓的臉，就是我們的貓咪董事長吉多。趴在軟墊上的模樣，也很有董事長的架勢。","translations":{"en":{"name":"Jiduo","role":"Chairman","intro":"With fluffy white fur and a round face, Chairman Jiduo looks every bit the part, even when stretched out on a cushion.","reviewed":true},"ja":{"name":"ジードゥオ","role":"会長","intro":"ふわふわの白い毛と丸い顔が目印のジードゥオ会長。クッションに寝そべる姿にも、どこか貫禄があります。","reviewed":true}},"photos":[{"src":"assets/portraits/jidu-0.webp","w":600,"h":600,"alt":{"zh":"吉多趴著休息","en":"Jiduo resting","ja":"くつろぐジードゥオ"}},{"src":"assets/portraits/jidu-1.webp","w":600,"h":600,"alt":{"zh":"吉多端坐","en":"Jiduo sitting upright","ja":"座っているジードゥオ"}},{"src":"assets/portraits/jidu-2.webp","w":600,"h":600,"alt":{"zh":"吉多窩在靠墊上","en":"Jiduo on a cushion","ja":"クッションの上のジードゥオ"}}]},{"visible":true,"reviewed":true,"publishAt":"","unpublishAt":"","createdAt":"2026-12-15T12:00:00.000Z","updatedAt":"2026-12-15T12:00:00.000Z","updatedBy":"seed","id":"xiduo","slug":"xiduo","name":"喜多","role":"經理","order":20,"autoplay":true,"intro":"一身虎斑紋、明亮的眼睛，這位是吉佳的貓咪經理喜多。從照片裡認識牠，也看看牠自在休息的日常。","translations":{"en":{"name":"Xiduo","role":"Manager","intro":"Meet Manager Xiduo, a bright-eyed tabby. These photos catch Xiduo off duty and taking life at an easy pace.","reviewed":true},"ja":{"name":"シードゥオ","role":"マネージャー","intro":"くっきりした縞模様と明るい瞳が特徴のシードゥオ。写真で、マネージャーののんびりした日常をのぞいてみてください。","reviewed":true}},"photos":[{"src":"assets/portraits/xiduo-0.webp","w":600,"h":600,"alt":{"zh":"喜多縮起前腳","en":"Xiduo with paws tucked in","ja":"前足をしまったシードゥオ"}},{"src":"assets/portraits/xiduo-1.webp","w":600,"h":600,"alt":{"zh":"喜多抬頭","en":"Xiduo looking up","ja":"見上げるシードゥオ"}},{"src":"assets/portraits/xiduo-2.webp","w":600,"h":600,"alt":{"zh":"喜多休息","en":"Xiduo resting","ja":"休んでいるシードゥオ"}},{"src":"assets/portraits/xiduo-3.webp","w":600,"h":600,"alt":{"zh":"喜多看向鏡頭","en":"Xiduo looking at the camera","ja":"カメラを見つめるシードゥオ"}}]},{"visible":true,"reviewed":true,"publishAt":"","unpublishAt":"","createdAt":"2026-12-15T12:00:00.000Z","updatedAt":"2026-12-15T12:00:00.000Z","updatedBy":"seed","id":"lulu","slug":"lulu","name":"嚕嚕","role":"店長","order":30,"autoplay":true,"intro":"戴著藍色項圈、抬頭看向鏡頭的嚕嚕，是大家熟悉的貓咪店長，也是吉佳親切的一面。","translations":{"en":{"name":"Lulu","role":"Store manager","intro":"Blue collar on and face tilted toward the camera, Lulu is our much-loved cat store manager and a friendly face at Jijia.","reviewed":true},"ja":{"name":"ルル","role":"店長","intro":"青い首輪をつけてカメラを見上げるルルは、皆さまにおなじみの猫店長。吉佳の親しみやすさを伝える存在です。","reviewed":true}},"photos":[{"src":"assets/portraits/lulu-0.webp","w":600,"h":600,"alt":{"zh":"嚕嚕抬頭望著鏡頭","en":"Lulu looking up","ja":"見上げるルル"}},{"src":"assets/portraits/lulu-1.webp","w":600,"h":600,"alt":{"zh":"嚕嚕午睡","en":"Lulu napping","ja":"お昼寝中のルル"}},{"src":"assets/portraits/lulu-2.webp","w":600,"h":600,"alt":{"zh":"嚕嚕好奇地張望","en":"Lulu looking curious","ja":"興味津々のルル"}},{"src":"assets/portraits/lulu-3.webp","w":600,"h":600,"alt":{"zh":"嚕嚕在窗光下休息","en":"Lulu resting in the light","ja":"日差しを浴びるルル"}}]},{"visible":true,"reviewed":true,"publishAt":"","unpublishAt":"","createdAt":"2026-12-15T12:00:00.000Z","updatedAt":"2026-12-15T12:00:00.000Z","updatedBy":"seed","id":"oululu","slug":"oululu","name":"歐嚕嚕","role":"副店長","order":40,"autoplay":true,"intro":"歐嚕嚕是我們從臺北市動物之家領養的美短捲耳貓，是個怕生的男生。目前他只親近嚕嚕和店裡的夥伴。之後，他會在二樓慢慢熟悉新環境。遇見他時，請留點距離，讓他自己決定何時靠近。","translations":{"en":{"name":"Oululu","role":"Assistant store manager","reviewed":true,"intro":"We adopted Oululu, a shy male American Shorthair with curled ears, from the Taipei Animal Shelter. For now, he only feels comfortable with Lulu and our staff. He’ll have time to settle in upstairs. If you see him, please give him space and let him come to you."},"ja":{"name":"オウルル","role":"副店長","reviewed":true,"intro":"台北市動物之家から迎えたオウルルは、くるんと反った耳が特徴のアメリカンショートヘアの男の子です。人見知りで、今はルルとスタッフにだけ心を許しています。これから2階で少しずつ新しい環境に慣れていく予定です。見かけても、そっと見守ってください。"}},"photos":[{"src":"assets/portraits/oululu-0.webp","w":600,"h":600,"alt":{"zh":"歐嚕嚕側身望向鏡頭","en":"Oululu looking at the camera","ja":"こちらを見つめるオウルル"}},{"src":"assets/portraits/oululu-1.webp","w":600,"h":600,"alt":{"zh":"歐嚕嚕低頭探看","en":"Oululu peeking up","ja":"上目遣いのオウルル"}},{"src":"assets/portraits/oululu-2.webp","w":600,"h":600,"alt":{"zh":"歐嚕嚕側躺休息","en":"Oululu lying on his side","ja":"横になったオウルル"}},{"src":"assets/portraits/oululu-3.webp","w":600,"h":600,"alt":{"zh":"歐嚕嚕坐著瞇起眼睛","en":"Oululu sitting with sleepy eyes","ja":"目を細めるオウルル"}}]}]};

// Production compatibility adapter. Each authenticated request uses its own Firebase ID token.
const project='jijia2026';
const root='https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents';
const {decodeFields,encodeFields}=mod_firestore;
const {validId,newId}=mod_store;
function connect(kv,auth,isLive,seed,fetcher=(...args)=>fetch(...args)){
 const local=kv?mod_store.kvStore(kv):mod_store.memoryStore(seed);
 const remote = (c,id) => ['products','news','productImages','admins','inquiries'].includes(c)||c==='settings'&&id==='site';
 const unpack=d=>{
   const row={...decodeFields(d.fields||{}),id:d.name.split('/').pop()};
   if(auth && ['products','news'].includes(d.name.split('/').at(-2)) && row.visible===undefined && row.reviewed===undefined){
     row.visible=row.reviewed=row.published===true;
   }
   return row
 };
 async function rest(path,method='GET',payload,allowMissing=false){
   const headers={'content-type':'application/json'};
   if(auth) headers.authorization=auth;
   const r=await fetcher(root+path,{method,headers,redirect:'manual',body:payload?JSON.stringify(payload):undefined});
   if(allowMissing&&r.status===404)return null;
   if(!r.ok)throw Error('Firestore '+method+' '+r.status);
   return r.status===204?{}:r.json()
 }
 const check=(c,id)=>{if(!validId(id)||!validId(c))throw Error('Invalid document name')};
 const writable=()=>{if(!isLive||!auth)throw Error('Read only')};
 return {
  async list(c){
   if(c==='settings')return (await Promise.all(['site','home'].map(id=>this.get(c,id)))).filter(Boolean);
   if(!remote(c))return local.list(c);
   if(!auth){
    if(!['products','news'].includes(c))throw Error('Not public');
    const rows=await rest(':runQuery','POST',{structuredQuery:{from:[{collectionId:c}],where:{fieldFilter:{field:{fieldPath:'published'},op:'EQUAL',value:{booleanValue:true}}},limit:500}});
    return rows.filter(x=>x.document).map(x=>unpack(x.document))
   }
   let result=[],next='';
   do{
    const j=await rest('/'+c+'?pageSize=250'+(next?'&pageToken='+encodeURIComponent(next):''));
    result.push(...(j.documents||[]).map(unpack));next=j.nextPageToken;
   }while(next);
   return result;
  },
  async get(c,id){
   if(!validId(id))return null;
   if(!remote(c,id))return local.get(c,id);
   check(c,id);
   const d=await rest('/'+c+'/'+id,'GET',undefined,true);
   return d?unpack(d):null
  },
  async put(c,id,doc){
   if(c==='inquiries'&&!id&&!auth){
    if(!isLive)throw Error('Preview only');
    const {type,name,contact,message,item,consent,status,createdAt}=doc;
    const d=await rest('/inquiries','POST',{fields:encodeFields({type,name,contact,message,item,consent,status,createdAt})});
    return d.name.split('/').pop()
   }
   writable();
   if(!remote(c,id))return local.put(c,id,doc);
   id=id||newId();check(c,id);
   const {id:skip,...data}=doc;
   await rest('/'+c+'/'+id,'PATCH',{fields:encodeFields(data)});
   return id
  },
  async patch(c,id,data){
   writable();check(c,id);
   if(!remote(c,id))return local.patch(c,id,data);
   const mask=Object.keys(data).map(k=>'updateMask.fieldPaths='+encodeURIComponent(k)).join('&');
   await rest('/'+c+'/'+id+'?currentDocument.exists=true&'+mask,'PATCH',{fields:encodeFields(data)});return id
  },
  async del(c,id){writable();check(c,id);if(!remote(c,id))return local.del(c,id);await rest('/'+c+'/'+id,'DELETE')}
 }
}
// Coalesce bursts within a Worker. Reconcile with the shared counter on the next hit.
const adminWindows=new Map();
function productionRate(kv){
 const regular=mod_router.kvRate(kv);
 return {async hit(key,limit,win){
   if(!key.startsWith('adm:'))return regular.hit(key,limit,win);
   const now=Date.now(),bucket=Math.floor(now/(win*1000)),k='rl:'+key+':'+bucket;
   let s=adminWindows.get(k);
   if(!s){
     if(adminWindows.size>=2048)adminWindows.delete(adminWindows.keys().next().value);
     s={ready:false,sent:0,pending:0,next:0,busy:false};adminWindows.set(k,s);
   }
   if(!s.ready){s.sent=Math.max(s.sent,Number(await kv.get(k)||0));s.ready=true}
   if(s.sent+s.pending>=limit)return false;
   s.pending++;
   if(s.busy||now<s.next)return true;
   s.busy=true;
   try{
     if(s.next)s.sent=Math.max(s.sent,Number(await kv.get(k)||0));
     const n=s.pending;
     if(s.sent>=limit)return false;
     try{
       await kv.put(k,String(Math.min(limit,s.sent+n)),{expirationTtl:win*2});
       s.sent+=n;s.pending-=n;
     }catch(e){
       if(!/429|too many requests/i.test(String(e)))throw e;
     }
     return s.sent+s.pending<=limit;
   }finally{s.next=Date.now()+1200;s.busy=false}
 }};
}
const fallbackRate=mod_router.memoryRate();
export default {async fetch(request,env,ctx){
 const u=new URL(request.url), p=u.pathname;
 if(!p.startsWith('/api/')&&!p.startsWith('/media/'))return env.ASSETS.fetch(request);
 const live=['jijiapharmacy.com','www.jijiapharmacy.com','jijia-pharmacy.pages.dev'].includes(u.hostname);
 const admin=p.startsWith('/api/admin/');
 if(!live&&(admin||request.method!=='GET'))return new Response('Preview only',{status:403});
 const auth=admin?request.headers.get('authorization'):null;
 const kv=live?env.JIJIA_PROD:null;
 if(live&&!kv)return new Response('Missing production data binding',{status:503});
 const store=connect(kv,auth,live,SEED);
 const app=mod_router.createApp({store,verifyIdToken:t=>mod_auth.verifyFirebaseIdToken(t,project),previewSecret:live?env.JIJIA_PREVIEW_SECRET:'',rate:kv?productionRate(kv):fallbackRate});
 return mod_server.withEdgeCache({request,env,waitUntil:v=>ctx.waitUntil(v)},()=>app(request))
}};
