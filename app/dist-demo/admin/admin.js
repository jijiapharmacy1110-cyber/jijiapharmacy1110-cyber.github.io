// 吉佳藥局｜管理後台
// 登入：Firebase Authentication（Google 帳號），與現行後台相同；權限：admins/{uid}（伺服器端檢查）。
// 所有讀寫都經過 /api/admin/*，前端不直接存取資料庫，也不放任何金鑰。
import { COLLECTIONS, WORKFLOW, SITE_FIELDS, HOME_FIELDS, LANG_LABEL, INQUIRY_STATUSES } from './lib/schema.js';
import { contentIssues } from './lib/policy.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEMO = !!$('meta[name="jijia-demo"]');
const CFG = await fetch('/admin/config.json').then((r) => r.json()).catch(() => ({}));
const API = CFG.apiBase || '';
let auth = null; // { token(): Promise<string>, signOut(), user }
let demoHandle = null;

/* ---------- 共用 ---------- */
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms); }
async function call(path, { method = 'GET', body } = {}) {
  const headers = { authorization: 'Bearer ' + (await auth.token()) };
  if (body !== undefined) headers['content-type'] = 'application/json';
  const init = { method, headers, body: body === undefined ? undefined : JSON.stringify(body) };
  let r;
  if (DEMO) { demoHandle ||= (await import('/js/demo.js')).handler(); r = await (await demoHandle)(new Request(location.origin + path, init)); }
  else r = await fetch(API + path, init);
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { toast('登入已過期或沒有管理權限，請重新登入'); showLogin(); throw new Error('401'); }
  if (!r.ok) throw new Error(j.error || '發生錯誤（' + r.status + '）');
  return j;
}
const mediaSrc = (m) => {
  if (m.src) return '/' + m.src.replace(/^\//, '');
  if (DEMO) { try { return JSON.parse(localStorage.getItem('jijia-demo:media/' + m.id)).data; } catch { return ''; } }
  return `${API}/media/${encodeURIComponent(m.id)}`;
};
const fmt = (iso) => (iso ? new Date(iso).toLocaleString('zh-TW', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const toLocalInput = (iso) => { if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const stateBadge = (s) => `<span class="badge" data-k="${esc(s?.key)}">${esc(s?.label || '')}</span>`;
// 有未儲存的修改時，關閉前先確認
let dirty = false;
const guardClose = () => !dirty || confirm('還有沒儲存的修改，確定要關閉嗎？');
$('#dlg').addEventListener('cancel', (e) => { if (!guardClose()) e.preventDefault(); });
$('#dlg-close').addEventListener('click', () => { if (guardClose()) $('#dlg').close(); });
$('#dlg').addEventListener('close', () => { dirty = false; });
function dialog(title, html) { $('#dlg-title').textContent = title; $('#dlg-body').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); return $('#dlg-body'); }
const busy = async (btn, fn) => { const t = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = '處理中…'; } try { return await fn(); } catch (e) { if (e.message !== '401') toast(e.message, 6000); throw e; } finally { if (btn) { btn.disabled = false; btn.textContent = t; } } };

/* ---------- 登入 ---------- */
function showLogin(msg) { $('#app').hidden = true; $('#login').hidden = false; if (msg) { $('#login-msg').hidden = false; $('#login-msg').textContent = msg; } }
async function initAuth() {
  if (DEMO) {
    $('#signin').textContent = '以展示帳號登入（測試用）';
    $('#login p').textContent = '展示版：資料只存在這台瀏覽器，內容為開發測試資料。';
    let on = sessionStorage.getItem('jijia-demo-auth') === '1';
    auth = { user: { email: 'demo@jijia.test' }, token: async () => (on ? 'demo-token' : ''), signOut: async () => { on = false; sessionStorage.removeItem('jijia-demo-auth'); } };
    $('#signin').onclick = () => { on = true; sessionStorage.setItem('jijia-demo-auth', '1'); start(); };
    return on ? start() : showLogin();
  }
  const V = '10.14.1', B = `https://www.gstatic.com/firebasejs/${V}/`;
  let initializeApp, A;
  try { [{ initializeApp }, A] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js')]); }
  catch { showLogin('無法載入 Google 登入元件。請確認網路連線後重新整理；若持續發生，請檢查網站安全標頭（CSP）是否允許 www.gstatic.com。'); $('#signin').disabled = true; return; }
  const app = initializeApp({ apiKey: CFG.firebase.apiKey, authDomain: CFG.firebase.authDomain || CFG.firebase.projectId + '.firebaseapp.com', projectId: CFG.firebase.projectId });
  const fa = A.getAuth(app);
  $('#signin').onclick = () => A.signInWithPopup(fa, new A.GoogleAuthProvider()).catch((e) => showLogin('登入失敗：' + (e.code || e.message)));
  A.onAuthStateChanged(fa, (u) => {
    if (!u) { auth = null; return showLogin(); }
    auth = { user: { email: u.email }, token: () => u.getIdToken(), signOut: () => A.signOut(fa) };
    start();
  });
}
async function start() {
  try { const me = await call('/api/admin/me'); $('#who').textContent = me.email || me.uid; }
  catch (e) { if (e.message !== '401') showLogin('這個帳號沒有管理權限。請在 Firebase 控制台的 admins 集合加入這個帳號的 UID。'); return; }
  $('#login').hidden = true; $('#app').hidden = false;
  $('#signout').onclick = async () => { await auth.signOut(); showLogin(); };
  route();
}

/* ---------- 導覽 ---------- */
const SECTIONS = [
  ['dashboard', '儀表板'], ['inquiries', '洽詢'], ['home', '首頁管理'], ['products', '商品與類別'], ['news', '最新消息'],
  ['species', '生態圖鑑'], ['members', '吉佳成員'], ['store', '店家資訊'], ['i18n', '多語系'], ['system', '網站設定與備份'],
];
function nav(cur) {
  $('#nav').innerHTML = SECTIONS.map(([k, l]) => `<li><a href="#${k}"${k === cur ? ' aria-current="page"' : ''}>${l}</a></li>`).join('');
  const m = $('.menu'); m.onclick = () => { const o = m.getAttribute('aria-expanded') !== 'true'; m.setAttribute('aria-expanded', o); $('#side').dataset.open = o; };
  $('#side').dataset.open = 'false'; m.setAttribute('aria-expanded', 'false');
}
window.addEventListener('hashchange', () => auth && route());
async function route() {
  const k = (location.hash.slice(1) || 'dashboard').split('/')[0];
  nav(k);
  const v = $('#view');
  v.innerHTML = '<p class="muted">載入中…</p>';
  try { await (VIEWS[k] || VIEWS.dashboard)(v); } catch (e) { if (e.message !== '401') v.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  v.focus({ preventScroll: true });
}

/* ---------- A 儀表板 ---------- */
const COL_LABEL = { products: '商品', news: '消息', species: '圖鑑', members: '成員', settings: '設定' };
const VIEWS = {};
VIEWS.dashboard = async (v) => {
  const d = await call('/api/admin/dashboard');
  const c = (col, k) => d.content[col]?.[k] || 0;
  v.innerHTML = `<h1>儀表板</h1>
<div class="stats">
<a class="stat" href="#inquiries"><b>${d.inquiries.new}</b><span>新洽詢</span></a>
<a class="stat" href="#inquiries"><b>${d.inquiries.doing}</b><span>處理中洽詢</span></a>
<a class="stat" href="#products"><b>${['products', 'news', 'species', 'members'].reduce((a, x) => a + c(x, 'review'), 0)}</b><span>待審核內容</span></a>
<a class="stat" href="#products"><b>${['products', 'news', 'species', 'members'].reduce((a, x) => a + c(x, 'blocked'), 0)}</b><span>被防呆擋下</span></a>
<a class="stat" href="#news"><b>${['products', 'news', 'species', 'members'].reduce((a, x) => a + c(x, 'scheduled'), 0)}</b><span>排程中</span></a>
<a class="stat" href="#i18n"><b>${d.translations}</b><span>缺翻譯的項目</span></a>
</div>
<h2>各區內容</h2>
<table class="tbl"><thead><tr><th>區塊</th><th>公開中</th><th>待審核</th><th>草稿</th><th>排程中</th><th>已下架</th><th>擋下</th></tr></thead><tbody>
${['products', 'news', 'species', 'members'].map((x) => `<tr><th scope="row"><a href="#${x}">${COLLECTIONS[x].label}</a></th>${['live', 'review', 'draft', 'scheduled', 'expired', 'blocked'].map((k) => `<td>${c(x, k)}</td>`).join('')}</tr>`).join('')}
</tbody></table>
<h2>最近的修改</h2>
<ul class="log">${(d.recent || []).map((r) => `<li><time>${fmt(r.at)}</time> ${esc(r.email || r.uid)}｜${esc(COL_LABEL[r.col] || r.col)}｜${esc({ create: '新增', update: '修改', delete: '刪除', undelete: '復原', revert: '回復舊版', restore: '從備份還原' }[r.action] || r.action)}</li>`).join('') || '<li class="muted">還沒有紀錄</li>'}</ul>
<p class="muted">公開條件：「顯示」與「已審核」都勾選、在排程時間內，且沒有被法規防呆擋下。網站約 1 分鐘內更新。</p>`;
};

/* ---------- 洽詢 ---------- */
const INQ_LABEL = { new: '新洽詢', doing: '處理中', replied: '已回覆', closed: '已結案' };
VIEWS.inquiries = async (v) => {
  const { items } = await call('/api/admin/inquiries');
  let filter = 'open';
  const draw = () => {
    const list = items.filter((q) => filter === 'all' || (filter === 'open' ? ['new', 'doing'].includes(q.status) : q.status === filter));
    v.innerHTML = `<h1>洽詢</h1><p class="muted">最多顯示最近 300 筆。洽詢內容含個人資料，處理完成 6 個月內請刪除。LINE 推播由 Firebase 雲端函式另外送出；送出表單成功＝已存進這裡。</p>
<div class="bar">${[['open', '未處理'], ['all', '全部'], ...INQUIRY_STATUSES.map((s) => [s, INQ_LABEL[s]])].map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === filter}">${l}</button>`).join('')}</div>
<div class="cards">${list.map((q) => `<article class="card"><header><b>${esc(q.type)}</b>｜${esc(q.name || '（未填稱呼）')}｜<a href="${/^[\d+\-\s()]+$/.test(q.contact) ? 'tel:' + esc(q.contact.replace(/[^\d+]/g, '')) : '#'}">${esc(q.contact)}</a><time>${fmt(q.createdAt)}</time></header>
${q.item ? `<p><b>品項：</b>${esc(q.item)}</p>` : ''}<p class="pre">${esc(q.message)}</p>
<div class="row"><label>狀態 <select data-st="${q.id}">${INQUIRY_STATUSES.map((s) => `<option value="${s}"${s === q.status ? ' selected' : ''}>${INQ_LABEL[s]}</option>`).join('')}</select></label>
<label class="grow">備註 <input data-note="${q.id}" value="${esc(q.note || '')}" maxlength="1000"></label>
<button class="btn btn-line sm" type="button" data-save="${q.id}">儲存</button><button class="btn btn-danger sm" type="button" data-del="${q.id}">刪除</button></div></article>`).join('') || '<p class="muted">沒有符合的洽詢。</p>'}</div>`;
  };
  draw();
  v.onclick = async (e) => {
    const f = e.target.closest('[data-f]'); if (f) { filter = f.dataset.f; return draw(); }
    const s = e.target.closest('[data-save]');
    if (s) { const id = s.dataset.save; await busy(s, () => call('/api/admin/inquiries/' + id, { method: 'PATCH', body: { status: $(`[data-st="${id}"]`).value, note: $(`[data-note="${id}"]`).value } })); toast('已儲存'); const q = items.find((x) => x.id === id); q.status = $(`[data-st="${id}"]`).value; q.note = $(`[data-note="${id}"]`).value; }
    const d = e.target.closest('[data-del]');
    if (d && confirm('確定刪除這筆洽詢？刪除後無法復原。')) { await busy(d, () => call('/api/admin/inquiries/' + d.dataset.del, { method: 'DELETE' })); items.splice(items.findIndex((x) => x.id === d.dataset.del), 1); draw(); toast('已刪除'); }
  };
};

/* ---------- 內容清單（商品、消息、圖鑑、成員） ---------- */
const PREVIEW_PATH = { products: (d) => '/products/', news: (d) => `/news/?id=${d.id}`, species: (d) => `/zukan/?s=${d.slug}`, members: () => '/members/' };
async function openPreview(path) {
  const w = window.open('about:blank', '_blank');
  try { const { token } = await call('/api/admin/preview-token', { method: 'POST' }); w.location = (CFG.siteBase || '') + path + '#pt=' + token; }
  catch (e) { w.close(); toast(e.message); }
}
function listView(col) {
  return async (v) => {
    const spec = COLLECTIONS[col];
    const { items } = await call('/api/admin/' + col);
    let showDeleted = false, q = '';
    const draw = () => {
      const list = items.filter((d) => (showDeleted ? d.deletedAt : !d.deletedAt) && (!q || JSON.stringify([d[spec.title], d.scientificName, d.category, d.code]).toLowerCase().includes(q)));
      $('#tbody', v).innerHTML = list.map((d) => `<tr>
<td><button class="link" type="button" data-edit="${d.id}">${esc(d[spec.title] || '（未命名）')}</button>${d.scientificName ? `<br><i>${esc(d.scientificName)}</i>` : ''}${col === 'products' ? `<br><span class="muted">${esc(d.floor)}｜${esc(d.category || '')}${d.inquirable === false ? '｜不可詢問' : ''}</span>` : ''}${col === 'news' ? `<br><span class="muted">${esc(d.date)}${d.pinned ? '｜置頂' : ''}</span>` : ''}</td>
<td>${stateBadge(d._state)}${d._issues?.length ? `<div class="issues">${d._issues.map(esc).join('<br>')}</div>` : ''}</td>
<td>${['en', 'ja'].map((l) => `<span class="tr" data-ok="${!d._missing?.[l]?.missing.length && d._missing?.[l]?.reviewed}">${l.toUpperCase()}${d._missing?.[l]?.missing.length ? ' 缺' + d._missing[l].missing.length : d._missing?.[l]?.reviewed ? ' ✓' : ' 未確認'}</span>`).join(' ')}</td>
<td class="muted">${fmt(d.updatedAt)}<br>${esc(d.updatedBy || '')}</td>
<td class="actions">${d.deletedAt ? `<button class="btn btn-line sm" type="button" data-undel="${d.id}">復原</button>` : `<button class="btn btn-line sm" type="button" data-edit="${d.id}">編輯</button><button class="btn btn-line sm" type="button" data-prev="${d.id}">預覽</button><button class="btn btn-danger sm" type="button" data-del="${d.id}">刪除</button>`}</td></tr>`).join('') || `<tr><td colspan="5" class="muted">沒有資料</td></tr>`;
    };
    v.innerHTML = `<h1>${spec.label}</h1>
${col === 'members' ? '<p class="muted">每位成員只放自己的照片，網站上每位成員各有一組獨立輪播。</p>' : ''}
${col === 'species' ? '<p class="muted">物種資料必須附上可查證的來源（https 連結），沒有來源不能公開。新匯入的資料預設「待審核」。</p>' : ''}
${col === 'products' ? '<p class="muted">藥品類，以及文案含「治療、降血壓」等醫療效能字詞的項目無法公開；藥品與受限制品項也不能加入詢問清單。</p>' : ''}
<div class="bar"><button class="btn btn-solid" type="button" data-new>新增</button><input type="search" placeholder="搜尋" aria-label="搜尋" data-q><label class="chk"><input type="checkbox" data-showdel> 顯示已刪除</label></div>
<table class="tbl"><thead><tr><th>名稱</th><th>狀態</th><th>翻譯</th><th>最後修改</th><th><span class="vh">動作</span></th></tr></thead><tbody id="tbody"></tbody></table>`;
    draw();
    $('[data-q]', v).oninput = (e) => { q = e.target.value.trim().toLowerCase(); draw(); };
    $('[data-showdel]', v).onchange = (e) => { showDeleted = e.target.checked; draw(); };
    v.onclick = async (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.new !== undefined) return editDoc(col, null, () => route());
      if (t.dataset.edit) return editDoc(col, items.find((d) => d.id === t.dataset.edit), () => route());
      if (t.dataset.prev) return openPreview(PREVIEW_PATH[col](items.find((d) => d.id === t.dataset.prev)));
      if (t.dataset.del && confirm('刪除後網站上不再顯示，可以在「顯示已刪除」裡復原。確定刪除？')) { await busy(t, () => call(`/api/admin/${col}/${t.dataset.del}`, { method: 'DELETE' })); toast('已刪除'); route(); }
      if (t.dataset.undel) { await busy(t, () => call(`/api/admin/${col}/${t.dataset.undel}/restore`, { method: 'POST' })); toast('已復原（仍需確認顯示與審核）'); route(); }
    };
  };
}
VIEWS.products = listView('products');
VIEWS.news = listView('news');
VIEWS.species = listView('species');
VIEWS.members = listView('members');

/* ---------- 編輯表單（依 schema 產生） ---------- */
function input(f, val, name = f.key) {
  const id = 'f-' + name.replace(/[^\w-]/g, '_');
  const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '';
  const req = f.required ? ' <span class="req">必填</span>' : '';
  switch (f.type) {
    case 'bool': return `<label class="chk field"><input type="checkbox" name="${name}" ${val === true ? 'checked' : ''}> ${esc(f.label)}${hint}</label>`;
    case 'select': return `<div class="field"><label for="${id}">${esc(f.label || f.key)}${req}</label><select id="${id}" name="${name}">${f.options.map((o) => `<option${o === val ? ' selected' : ''} value="${esc(o)}">${esc(o || '（未設定）')}</option>`).join('')}</select>${hint}</div>`;
    case 'textarea': return `<div class="field"><label for="${id}">${esc(f.label || f.key)}${req}</label><textarea id="${id}" name="${name}" rows="${f.rows || 3}" maxlength="${f.max || 4000}">${esc(val || '')}</textarea>${hint}</div>`;
    case 'number': return `<div class="field"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${name}" type="number" step="any" value="${val ?? ''}">${hint}</div>`;
    case 'date': return `<div class="field"><label for="${id}">${esc(f.label)}${req}</label><input id="${id}" name="${name}" type="date" value="${esc(val || '')}"></div>`;
    case 'datetime': return `<div class="field"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${name}" type="datetime-local" value="${toLocalInput(val)}">${hint}</div>`;
    case 'url': return `<div class="field"><label for="${id}">${esc(f.label || f.key)}</label><input id="${id}" name="${name}" type="url" placeholder="https://" value="${esc(val || '')}">${hint}</div>`;
    case 'media': case 'photos': return `<fieldset class="field media" data-media="${name}" data-type="${f.type}" data-max="${f.max || 6}"><legend>${esc(f.label)}</legend><div class="thumbs"></div><label class="btn btn-line sm">上傳圖片<input type="file" accept="image/*" multiple hidden></label><span class="hint">會自動壓縮成 WebP（長邊 1600px）。請保持原始比例，不要裁切變形。</span></fieldset>`;
    case 'sources': return `<fieldset class="field" data-sources><legend>${esc(f.label)}${req}</legend><div class="src-rows"></div><button class="btn btn-line sm" type="button" data-add-src>新增來源</button>${hint}</fieldset>`;
    default: return `<div class="field"><label for="${id}">${esc(f.label || f.key)}${req}</label><input id="${id}" name="${name}" maxlength="${f.max || 400}" value="${esc(val || '')}" ${f.pattern ? `pattern="${esc(f.pattern)}"` : ''}>${hint}</div>`;
  }
}
function mediaEditor(fs, list) {
  const type = fs.dataset.type, max = Number(fs.dataset.max);
  const thumbs = $('.thumbs', fs);
  fs._items = (list || []).map((m) => ({ ...m, alt: { zh: '', en: '', ja: '', ...(m.alt || {}) } }));
  const draw = () => {
    thumbs.innerHTML = fs._items.map((m, i) => `<div class="thumb"><img src="${esc(mediaSrc(m))}" alt=""><div class="alts">${['zh', 'en', 'ja'].map((l) => `<input aria-label="替代文字 ${LANG_LABEL[l]}" placeholder="替代文字（${LANG_LABEL[l]}）" data-alt="${i}" data-l="${l}" value="${esc(m.alt[l])}" maxlength="120">`).join('')}</div>
<div class="ops"><button type="button" class="btn btn-line sm" data-up="${i}" ${i ? '' : 'disabled'} aria-label="往前">↑</button><button type="button" class="btn btn-danger sm" data-rm="${i}">移除</button></div></div>`).join('') || '<p class="muted">尚無圖片</p>';
  };
  draw();
  fs.addEventListener('input', (e) => { const a = e.target.closest('[data-alt]'); if (a) fs._items[a.dataset.alt].alt[a.dataset.l] = a.value; });
  fs.addEventListener('click', (e) => {
    const up = e.target.closest('[data-up]'); if (up) { const i = +up.dataset.up; [fs._items[i - 1], fs._items[i]] = [fs._items[i], fs._items[i - 1]]; draw(); }
    const rm = e.target.closest('[data-rm]'); if (rm) { fs._items.splice(+rm.dataset.rm, 1); draw(); }
  });
  $('input[type=file]', fs).addEventListener('change', async (e) => {
    for (const file of [...e.target.files]) {
      if (fs._items.length >= max) { toast(`最多 ${max} 張`); break; }
      try { const img = await compress(file); const { id } = await call('/api/admin/media', { method: 'POST', body: img }); fs._items.push({ id, w: img.w, h: img.h, alt: { zh: '', en: '', ja: '' } }); draw(); }
      catch (err) { toast('上傳失敗：' + err.message, 6000); }
    }
    e.target.value = '';
  });
  void type;
}
async function compress(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  for (const q of [0.82, 0.72, 0.6, 0.5]) { const data = c.toDataURL('image/webp', q); if (data.length < 850000) return { data, w, h }; }
  throw new Error('圖片太大，請先縮小後再上傳');
}
function sourcesEditor(fs, list) {
  const rows = $('.src-rows', fs);
  const add = (s = {}) => { const d = document.createElement('div'); d.className = 'src-row'; d.innerHTML = `<input placeholder="來源名稱" aria-label="來源名稱" data-k="title" value="${esc(s.title || '')}" maxlength="200"><input placeholder="https://" aria-label="網址" data-k="url" type="url" value="${esc(s.url || '')}"><input type="date" aria-label="查閱日期" data-k="checkedAt" value="${esc(s.checkedAt || '')}"><button type="button" class="btn btn-danger sm" data-rm-src>移除</button>`; rows.append(d); };
  (list || []).forEach(add);
  fs.addEventListener('click', (e) => { if (e.target.closest('[data-add-src]')) add(); const r = e.target.closest('[data-rm-src]'); if (r) r.parentElement.remove(); });
  fs._read = () => $$('.src-row', rows).map((r) => Object.fromEntries($$('[data-k]', r).map((i) => [i.dataset.k, i.value.trim()]))).filter((s) => s.url);
}
async function editDoc(col, doc, done) {
  const spec = COLLECTIONS[col];
  if (doc?.id) doc = (await call(`/api/admin/${col}/${doc.id}`)).item;
  doc = doc || { visible: false, reviewed: false, ...(col === 'news' ? { date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10) } : {}), ...(col === 'products' ? { floor: '2F', inquirable: true, order: 100 } : {}), ...(col === 'members' ? { autoplay: true, order: 100 } : {}) };
  const main = spec.fields.map((f) => input(f, doc[f.key])).join('');
  const i18nFields = spec.fields.filter((f) => f.i18n);
  const tr = (l) => `<fieldset class="field lang-box"><legend>${LANG_LABEL[l]}</legend>${i18nFields.map((f) => input({ ...f, required: false }, doc.translations?.[l]?.[f.key], `tr.${l}.${f.key}`)).join('')}
<label class="chk"><input type="checkbox" name="tr.${l}.reviewed" ${doc.translations?.[l]?.reviewed ? 'checked' : ''}> 譯文已由人工確認（未勾選時網站顯示中文並標示）</label></fieldset>`;
  const wf = WORKFLOW.map((f) => input(f, doc[f.key])).join('');
  const body = dialog(doc.id ? `編輯：${doc[spec.title] || ''}` : `新增${spec.label}`, `<form class="edit" novalidate>
<div class="cols"><div>${main}</div><div><fieldset class="field wf"><legend>發布</legend>${wf}</fieldset>
<div class="issues" data-issues></div>${doc.id ? `<details class="hist"><summary>修改紀錄</summary><div data-hist>載入中…</div></details>` : ''}</div></div>
${i18nFields.length ? `<h3>翻譯</h3><p class="muted">醫療與健康相關內容的譯文，需人工確認後才會顯示在英文、日文網站。</p><div class="cols">${tr('en')}${tr('ja')}</div>` : ''}
<p class="err" data-err role="alert" hidden></p>
<div class="bar sticky"><button class="btn btn-solid" type="submit">儲存</button>${doc.id ? `<button class="btn btn-line" type="button" data-prev>儲存後預覽</button>` : ''}<span class="muted">「顯示」＋「已審核」都勾選才會公開。</span></div></form>`);
  const form = $('form', body);
  $$('[data-media]', form).forEach((fs) => mediaEditor(fs, doc[fs.dataset.media]));
  $$('[data-sources]', form).forEach((fs) => sourcesEditor(fs, doc.sources));
  const read = () => {
    const out = { translations: { en: {}, ja: {} } };
    for (const f of [...spec.fields, ...WORKFLOW]) {
      if (f.type === 'media' || f.type === 'photos') { out[f.key] = $(`[data-media="${f.key}"]`, form)._items; continue; }
      if (f.type === 'sources') { out[f.key] = $('[data-sources]', form)._read(); continue; }
      const el = form.elements[f.key]; if (!el) continue;
      out[f.key] = f.type === 'bool' ? el.checked : f.type === 'number' ? (el.value === '' ? null : Number(el.value)) : f.type === 'datetime' ? (el.value ? new Date(el.value).toISOString() : '') : el.value;
    }
    for (const l of ['en', 'ja']) { for (const f of i18nFields) { const el = form.elements[`tr.${l}.${f.key}`]; if (el?.value) out.translations[l][f.key] = el.value; } out.translations[l].reviewed = form.elements[`tr.${l}.reviewed`]?.checked === true; }
    return out;
  };
  const check = () => { const iss = contentIssues(col, read()); $('[data-issues]', form).innerHTML = iss.length ? `<b>法規防呆提醒</b><ul>${iss.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p>有提醒時只能存成待審核。</p>` : ''; };
  form.addEventListener('input', () => { dirty = true; check(); }); check();
  const save = async (btn) => {
    const err = $('[data-err]', form); err.hidden = true;
    try { const r = await busy(btn, () => call(`/api/admin/${col}/${doc.id || 'new'}`, { method: 'PUT', body: read() })); doc.id = r.id; dirty = false; toast(`已儲存（${r.state.label}）`); return true; }
    catch (e) { err.hidden = false; err.textContent = e.message; return false; }
  };
  form.onsubmit = async (e) => { e.preventDefault(); if (await save($('button[type=submit]', form))) { $('#dlg').close(); done?.(); } };
  $('[data-prev]', form)?.addEventListener('click', async (e) => { if (await save(e.target)) openPreview(PREVIEW_PATH[col](read().slug ? { ...doc, ...read() } : doc)); });
  if (doc.id) {
    const { items } = await call(`/api/admin/revisions?col=${col}&id=${doc.id}`);
    $('[data-hist]', form).innerHTML = items.length ? `<ul class="log">${items.map((r) => `<li><time>${fmt(r.at)}</time> ${esc(r.email || '')}｜${esc(r.action)} ${r.before ? `<button type="button" class="btn btn-line sm" data-revert="${r.id}">回復到這次修改前</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted">沒有紀錄</p>';
    form.addEventListener('click', async (e) => { const b = e.target.closest('[data-revert]'); if (b && confirm('回復後會變成「待審核」，需要重新審核才會公開。確定？')) { await busy(b, () => call(`/api/admin/${col}/${doc.id}/revert`, { method: 'POST', body: { revision: b.dataset.revert } })); toast('已回復'); $('#dlg').close(); done?.(); } });
  }
}

/* ---------- 首頁、店家資訊（設定） ---------- */
function settingsView(which, fields, title, intro) {
  return async (v) => {
    const cur = await call('/api/admin/settings/' + which);
    const groups = [...new Set(fields.map((f) => f.group || ''))];
    const i18n = fields.filter((f) => f.i18n);
    v.innerHTML = `<h1>${title}</h1><p class="muted">${intro}</p><form class="edit" novalidate>
${groups.map((g) => `<fieldset class="field"><legend>${esc(g || '內容')}</legend>${fields.filter((f) => (f.group || '') === g).map((f) => input({ ...f, label: f.label || f.key }, cur.values[f.key], 'v.' + f.key)).join('')}</fieldset>`).join('')}
${i18n.length ? `<h2>翻譯</h2><div class="cols">${['en', 'ja'].map((l) => `<fieldset class="field lang-box"><legend>${LANG_LABEL[l]}</legend>${i18n.map((f) => input({ ...f, label: f.label || f.key }, cur.translations?.[l]?.[f.key], `t.${l}.${f.key}`)).join('')}<label class="chk"><input type="checkbox" name="t.${l}.reviewed" ${cur.translations?.[l]?.reviewed ? 'checked' : ''}> 譯文已由人工確認</label></fieldset>`).join('')}</div>` : ''}
<p class="err" data-err hidden role="alert"></p><div class="bar sticky"><button class="btn btn-solid" type="submit">儲存</button><span class="muted">${cur.updatedAt ? '上次儲存：' + fmt(cur.updatedAt) : ''}</span></div></form>`;
    const form = $('form', v);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const values = {}, translations = { en: {}, ja: {} };
      for (const f of fields) { const el = form.elements['v.' + f.key]; if (el) values[f.key] = f.type === 'bool' ? el.checked : el.value.trim(); }
      for (const l of ['en', 'ja']) { for (const f of i18n) { const el = form.elements[`t.${l}.${f.key}`]; if (el?.value) translations[l][f.key] = el.value.trim(); } translations[l].reviewed = form.elements[`t.${l}.reviewed`]?.checked === true; }
      try { await busy($('button[type=submit]', form), () => call('/api/admin/settings/' + which, { method: 'PUT', body: { values, translations } })); toast('已儲存，網站約 1 分鐘內更新'); }
      catch (er) { $('[data-err]', form).hidden = false; $('[data-err]', form).textContent = er.message; }
    };
  };
}
VIEWS.home = async (v) => {
  await settingsView('home', HOME_FIELDS, '首頁管理', '控制首頁各區塊是否顯示。「精選商品」請到商品勾選「首頁精選」；圖鑑、成員、消息只會顯示已公開的內容，沒有內容時該區塊自動隱藏。')(v);
  v.insertAdjacentHTML('beforeend', `<p><button class="btn btn-line" type="button" id="pv-home">預覽首頁（含未公開內容）</button></p>`);
  $('#pv-home').onclick = () => openPreview('/');
};
VIEWS.store = settingsView('site', SITE_FIELDS, '店家資訊', '營業狀態、時間、聯絡方式、經營主體與各項服務狀態。沒有填寫的欄位，網站上就不顯示那一列。二樓分類只有「已啟用」或「洽詢中」會出現在首頁的二樓清單。');

/* ---------- H 多語系 ---------- */
VIEWS.i18n = async (v) => {
  const cols = ['products', 'news', 'species', 'members'];
  const all = await Promise.all(cols.map((c) => call('/api/admin/' + c)));
  const rows = [];
  cols.forEach((c, i) => all[i].items.filter((d) => !d.deletedAt).forEach((d) => { for (const l of ['en', 'ja']) { const m = d._missing[l]; if (m.missing.length || !m.reviewed) rows.push({ c, d, l, m }); } }));
  v.innerHTML = `<h1>多語系</h1><p class="muted">英文與日文的譯文需要人工確認（勾選「譯文已由人工確認」）才會在外語網站使用；否則外語網站顯示中文，並標示「此內容暫以中文顯示」。網站介面文字的新譯文清單見 docs/translations-to-review.md。</p>
<table class="tbl"><thead><tr><th>區塊</th><th>項目</th><th>語言</th><th>缺少欄位</th><th>確認</th><th></th></tr></thead><tbody>${rows.map((r) => `<tr><td>${COLLECTIONS[r.c].label}</td><td>${esc(r.d[COLLECTIONS[r.c].title])}</td><td>${r.l.toUpperCase()}</td><td>${r.m.missing.map((k) => esc(COLLECTIONS[r.c].fields.find((f) => f.key === k)?.label || k)).join('、') || '—'}</td><td>${r.m.reviewed ? '✓' : '未確認'}</td><td><button class="btn btn-line sm" type="button" data-c="${r.c}" data-id="${r.d.id}">編輯</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">全部都已翻譯並確認</td></tr>'}</tbody></table>`;
  v.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) editDoc(b.dataset.c, { id: b.dataset.id }, () => route()); };
};

/* ---------- I 網站設定與備份 ---------- */
VIEWS.system = async (v) => {
  v.innerHTML = `<h1>網站設定與備份</h1>
<section class="panel"><h2>預覽</h2><p>預覽連結 30 分鐘內有效，只有用後台按鈕開啟才看得到未公開內容；只在網址加上 ?preview=1 沒有作用。</p><button class="btn btn-line" type="button" id="pv">預覽網站</button></section>
<section class="panel"><h2>備份</h2><p>下載全部內容（商品、消息、圖鑑、成員、設定、洽詢、圖片）成一個 JSON 檔。建議每次大量修改前先備份。</p><button class="btn btn-solid" type="button" id="exp">下載備份</button></section>
<section class="panel"><h2>從備份還原</h2><p>先「試跑」看看會還原幾筆，確認後再正式還原。還原會覆蓋同 ID 的資料，並留下修改紀錄；洽詢不會被還原。</p>
<input type="file" accept="application/json" id="imp-file" aria-label="選擇備份檔"> <button class="btn btn-line" type="button" id="dry">試跑</button> <button class="btn btn-danger" type="button" id="imp" disabled>正式還原</button><pre id="imp-out" class="muted"></pre></section>
<section class="panel"><h2>最近 100 筆修改紀錄</h2><div id="revs">載入中…</div></section>`;
  $('#pv').onclick = () => openPreview('/');
  $('#exp').onclick = (e) => busy(e.target, async () => { const j = await call('/api/admin/export'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(j)], { type: 'application/json' })); a.download = `jijia-backup-${j.exportedAt.slice(0, 10)}.json`; a.click(); });
  let data = null;
  $('#imp-file').onchange = async (e) => { try { data = JSON.parse(await e.target.files[0].text()); $('#imp-out').textContent = '已讀取，請先試跑。'; } catch { data = null; $('#imp-out').textContent = '這不是有效的備份檔'; } };
  $('#dry').onclick = (e) => data && busy(e.target, async () => { const r = await call('/api/admin/import', { method: 'POST', body: { data, dryRun: true } }); $('#imp-out').textContent = '將還原：' + Object.entries(r.summary).map(([k, n]) => `${k} ${n} 筆`).join('、'); $('#imp').disabled = false; });
  $('#imp').onclick = (e) => data && confirm('確定還原？同 ID 的資料會被覆蓋。') && busy(e.target, async () => { await call('/api/admin/import', { method: 'POST', body: { data } }); toast('已還原'); $('#imp').disabled = true; });
  const { items } = await call('/api/admin/revisions');
  $('#revs').innerHTML = `<ul class="log">${items.map((r) => `<li><time>${fmt(r.at)}</time> ${esc(r.email || r.uid)}｜${esc(COL_LABEL[r.col] || r.col)}｜${esc(r.action)}</li>`).join('') || '<li class="muted">沒有紀錄</li>'}</ul>`;
};

initAuth();
