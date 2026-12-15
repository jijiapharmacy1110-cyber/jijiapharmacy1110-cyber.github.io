// 資料存取介面：list / get / put / patch / del
// - kvStore：Cloudflare KV（本機開發、預覽環境）
// - memoryStore：測試
// - webStore：瀏覽器 localStorage（只用於離線展示版，資料標示為開發測試資料）
// - firestoreStore：正式環境，見 firestore.js

export const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(b, (x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
};
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
export const validId = (id) => typeof id === 'string' && ID_RE.test(id);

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

export function memoryStore(seed = {}) {
  const m = new Map();
  for (const [col, docs] of Object.entries(seed)) for (const d of docs) { const { id, ...r } = d; m.set(`${col}/${id}`, JSON.stringify(r)); }
  return keyed({ kind: 'memory', get: (k) => m.get(k), set: (k, v) => m.set(k, v), remove: (k) => m.delete(k), keys: (p) => [...m.keys()].filter((k) => k.startsWith(p)) });
}

export function kvStore(kv) {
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

export function webStore(ls, ns = 'jijia-demo:') {
  return keyed({
    kind: 'web',
    get: (k) => ls.getItem(ns + k),
    set: (k, v) => ls.setItem(ns + k, v),
    remove: (k) => ls.removeItem(ns + k),
    keys: (p) => { const o = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(ns + p)) o.push(k.slice(ns.length)); } return o; },
  });
}
