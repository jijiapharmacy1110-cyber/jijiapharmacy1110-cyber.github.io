// 統一資料層：公開 API、洽詢 API、管理 API、圖片。
// Cloudflare Pages Functions 與離線展示版共用這支程式。
import { COLLECTIONS, SITE_FIELDS, SITE_DEFAULTS, HOME_FIELDS, HOME_DEFAULTS, INQUIRY_TYPES, INQUIRY_STATUSES, LANGS, WORKFLOW } from './schema.js';
import { isPublic, project, contentIssues, stateOf, inquirable, legacyPublished, missingTranslations } from './policy.js';
import { signPreview, verifyPreview } from './auth.js';
import { validId } from './store.js';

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
export function cleanDoc(col, input) {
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
export function createApp(opts) {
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
      try { return json({ token: await signPreview(previewSecret, user.uid, 1800, now()), expiresIn: 1800 }); } catch (e) { return err(500, e.message); }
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
export function kvRate(kv) {
  return { async hit(key, limit, win) { const b = Math.floor(Date.now() / 1000 / win); const k = `rl:${key}:${b}`; const n = Number((await kv.get(k)) || 0) + 1; await kv.put(k, String(n), { expirationTtl: Math.max(60, win * 2) }); return n <= limit; } };
}
export function memoryRate() {
  const m = new Map();
  return { async hit(key, limit, win) { const b = Math.floor(Date.now() / 1000 / win); const k = `${key}:${b}`; const n = (m.get(k) || 0) + 1; m.set(k, n); return n <= limit; } };
}
