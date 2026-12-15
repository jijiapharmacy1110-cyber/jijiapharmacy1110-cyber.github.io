// 吉佳藥局｜前台執行程式（不依賴框架）
// 資料一律來自 /api/public/*（伺服器只回傳「顯示＝是、已審核＝是、在排程內」的內容）。
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const UI = JSON.parse($('#ui')?.textContent || '{}');
const LANG = document.documentElement.dataset.lang || 'zh';
const PAGE = document.documentElement.dataset.page;
const DEMO = !!$('meta[name="jijia-demo"]');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const PREFIX = { zh: '', en: '/en', ja: '/ja' };
const LANG_KEY = 'jijia-language'; // 與現行站相同的鍵名
const LIST_KEY = 'jijia-inquiry-list';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 無痕模式 */ } } };
const toast = (msg) => { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2600); };

/* ---------- 資料存取 ---------- */
let demoHandle = null;
function previewToken() {
  const m = /[#&]pt=([A-Za-z0-9._-]+)/.exec(location.hash);
  if (m) { try { sessionStorage.setItem('jijia-pt', m[1]); } catch {} history.replaceState(null, '', location.pathname + location.search); }
  try { return sessionStorage.getItem('jijia-pt') || ''; } catch { return ''; }
}
const PT = previewToken();
async function api(path, init = {}) {
  const headers = { ...(init.headers || {}) };
  if (PT && path.startsWith('/api/public/')) headers['x-preview-token'] = PT;
  if (DEMO) {
    demoHandle ||= (await import('./demo.js')).handler();
    const res = await (await demoHandle)(new Request(location.origin + path, { ...init, headers }));
    return res;
  }
  return fetch(path, { ...init, headers });
}
const getJSON = async (path) => { const r = await api(path); if (!r.ok) throw new Error(r.status); return r.json(); };
const media = (id) => {
  if (!DEMO) return `/media/${encodeURIComponent(id)}`;
  try { return JSON.parse(localStorage.getItem('jijia-demo:media/' + id)).data; } catch { return ''; }
};

/* ---------- 版面互動 ---------- */
function initChrome() {
  const btn = $('.menu-btn'), nav = $('#nav');
  const label = $('.t', btn || document.createElement('i'));
  const openText = label?.textContent || '';
  btn?.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', open); nav.dataset.open = open;
    if (label) label.textContent = open ? UI.close : openText;
    $('.nav-scrim')?.remove();
    if (open) { const sc = document.createElement('div'); sc.className = 'nav-scrim'; sc.onclick = () => btn.click(); document.body.append(sc); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn?.getAttribute('aria-expanded') === 'true') { btn.click(); btn.focus(); } });
  $$('[data-set-lang]').forEach((a) => a.addEventListener('click', () => store.set(LANG_KEY, { zh: 'zh-Hant', en: 'en', ja: 'ja' }[a.dataset.setLang])));
  // 記住語言：從首頁進來、偏好與目前語言不同時，提示切換（不強制跳轉，避免干擾搜尋引擎與分享連結）
  const pref = { 'zh-Hant': 'zh', en: 'en', ja: 'ja' }[store.get(LANG_KEY, '')];
  const fromSite = document.referrer && new URL(document.referrer).origin === location.origin;
  if (pref && pref !== LANG && !fromSite && !sessionStorage.getItem('jijia-lang-asked')) {
    try { sessionStorage.setItem('jijia-lang-asked', '1'); } catch {}
    const bar = document.createElement('div');
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'language');
    const target = PREFIX[pref] + location.pathname.replace(/^\/(en|ja)(?=\/)/, '');
    const T3 = { zh: ['你上次使用中文瀏覽，要切換到中文版嗎？', '切換到中文', '不用'], en: ['You used English last time. Switch to the English site?', 'Switch to English', 'No thanks'], ja: ['前回は日本語で閲覧されました。日本語版に切り替えますか？', '日本語に切り替える', 'このまま'] }[pref];
    bar.className = 'lang-bar';
    bar.innerHTML = `<div class="wrap"><span lang="${pref === 'zh' ? 'zh-Hant' : pref}">${esc(T3[0])}</span> <a class="btn btn-solid" href="${esc(target)}" lang="${pref === 'zh' ? 'zh-Hant' : pref}">${esc(T3[1])}</a><button type="button" class="btn btn-quiet" lang="${pref === 'zh' ? 'zh-Hant' : pref}">${esc(T3[2])}</button></div>`;
    bar.querySelector('button').onclick = () => bar.remove();
    document.body.prepend(bar);
  }
  $$('[data-toggle]').forEach((b) => b.addEventListener('click', () => { const t = document.getElementById(b.dataset.toggle); t.hidden = !t.hidden; b.setAttribute('aria-expanded', String(!t.hidden)); }));
  $$('.year').forEach((n) => { n.textContent = new Date().getFullYear(); });
  $$('[data-copy-addr]').forEach((b) => b.addEventListener('click', () => copy($('[data-s="地址"]')?.textContent || '')));
  $$('[data-copy-from]').forEach((b) => b.addEventListener('click', () => copy(document.getElementById(b.dataset.copyFrom).value)));
  if (DEMO) bar(UI.demo, 'demo-bar');
  // 進場淡入
  if ('IntersectionObserver' in window && !reduce.matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.section .section-head, .section .two-col, .plates, .members').forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('reveal'); io.observe(el); } });
  }
}
function bar(text, cls) { const b = document.createElement('div'); b.className = cls; b.setAttribute('role', 'status'); b.textContent = text; document.body.prepend(b); }
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(UI.copied || '✓'); }
  catch { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast(UI.copied || '✓'); }
}
UI.copied ||= { zh: '已複製', en: 'Copied', ja: 'コピーしました' }[LANG];

/* ---------- 樓層切換（招牌互動） ---------- */
function initFloors() {
  const root = $('[data-floor-root]');
  if (!root) return;
  const btns = $$('[data-floor-btn]', root);
  $$('.sec-paws .paw', root).forEach((p, i) => p.style.setProperty('--i', i));
  const apply = (floor, push, focus) => {
    const go = () => {
      root.dataset.floor = floor;
      btns.forEach((b) => { const on = b.dataset.floorBtn === floor; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      $$('[data-floor-panel]', root).forEach((p) => { p.hidden = p.dataset.floorPanel !== floor; });
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', floor === '2f' ? '#183D32' : '#F7F4ED');
      const live = $('[data-floor-live]'); if (live && push) live.textContent = live.dataset[floor === '2f' ? '2f' : '1f'];
    };
    if (document.startViewTransition && !reduce.matches && push) document.startViewTransition(go); else go();
    if (push) { const u = new URL(location); u.searchParams.set('floor', floor); history.replaceState(null, '', u); }
    if (focus) btns.find((b) => b.dataset.floorBtn === floor)?.focus();
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => apply(b.dataset.floorBtn, true));
    b.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -99, End: 99 }[e.key];
      if (!k) return;
      e.preventDefault();
      const n = k === -99 ? btns[0] : k === 99 ? btns.at(-1) : btns[(i + k + btns.length) % btns.length];
      apply(n.dataset.floorBtn, true, true);
    });
  });
  $('[data-goto-2f]')?.addEventListener('click', (e) => {
    e.preventDefault(); apply('2f', true, true);
    const art = $('.hero-art', root); const r = art?.getBoundingClientRect();
    if (art && (r.top < 0 || r.bottom > innerHeight)) art.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' });
  });
  const q = new URL(location).searchParams.get('floor');
  apply(q === '2f' ? '2f' : '1f', false);
}

/* ---------- 設定（營業資訊） ---------- */
let SETTINGS = {};
function lineHref(s) {
  const id = String(s['LINE ID'] || '').trim();
  if (/^@?[A-Za-z0-9._-]{2,40}$/.test(id)) return 'https://line.me/R/ti/p/' + encodeURIComponent(id.startsWith('@') ? id : '@' + id);
  return /^https:\/\/(line\.me|lin\.ee)\//.test(s['LINE連結'] || '') ? s['LINE連結'] : '';
}
function applySettings(s, fallback) {
  SETTINGS = s;
  const status = UI.statuses || {};
  $$('[data-s]').forEach((el) => {
    const k = el.dataset.s;
    if (k in status && el.classList.contains('status')) return; // 狀態圖例
    const v = s[k];
    if (v) el.textContent = v; else if (el.dataset.empty) el.textContent = el.dataset.empty;
  });
  $$('[data-if]').forEach((el) => { el.hidden = !s[el.dataset.if]; });
  $$('[data-href]').forEach((el) => { const v = s[el.dataset.href]; if (/^https:\/\//.test(v || '')) el.href = v; else el.closest('[data-if]') ? 0 : el.hidden = !v; });
  const st = s['營業狀態'] || '籌備中';
  $$('[data-stamp]').forEach((el) => { el.dataset.state = st; const t = $('[data-s-state]', el); if (t) t.textContent = (UI.siteStates || {})[st] || st; });
  $$('[data-when-preopen]').forEach((el) => { el.hidden = st !== '籌備中'; });
  const notice = $('#notice'); if (notice) notice.hidden = !s['全站公告'];
  const tel = s['電話'] ? 'tel:+886' + s['電話'].replace(/\D/g, '').replace(/^0/, '') : '';
  if (tel) $$('[data-tel]').forEach((a) => { a.href = tel; });
  if (s['地址']) $$('[data-map]').forEach((a) => { a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s['地址'] + ' 吉佳藥局'); });
  const line = lineHref(s);
  $$('[data-line]').forEach((a) => { a.hidden = !line; if (line) a.href = line; });
  $$('[data-svc]').forEach((el) => { const v = s[el.dataset.svc] || '規劃中'; el.dataset.s = v; el.textContent = status[v] || v; });
  $$('[data-svc-paused]').forEach((el) => { el.hidden = s[el.dataset.svcPaused] !== '暫停'; });
  // 二樓：只列出「已啟用／洽詢中」的分類，其他（規劃中、暫停）不顯示
  const open = $('[data-open2f]');
  if (open) {
    const keys = ['特寵寄宿', '飼養設備與耗材', '生態造景', '生物標本', '參觀預約'].filter((k) => ['已啟用', '洽詢中'].includes(s[k]));
    open.innerHTML = keys.map((k) => `<li><span>${esc(SVC_NAMES[LANG][k] || k)}</span><span class="status" data-s="${esc(s[k])}">${esc(status[s[k]])}</span></li>`).join('');
    $('[data-open2f-empty]').hidden = keys.length > 0;
  }
  const ent = [s['一樓經營主體'], s['二樓經營主體']].filter(Boolean);
  $$('[data-entities]').forEach((el) => { el.textContent = ent.join('　'); });
  if (fallback && LANG !== 'zh') $$('[data-s="營業時間"]').forEach((el) => el.setAttribute('lang', 'zh-Hant'));
}
const SVC_NAMES = {
  zh: { '特寵寄宿': '特寵寄宿洽詢', '飼養設備與耗材': '飼養設備與耗材', '生態造景': '雨林與水陸造景', '生物標本': '生物標本藝術', '參觀預約': '預約參觀' },
  en: { '特寵寄宿': 'Exotic pet boarding', '飼養設備與耗材': 'Husbandry equipment and supplies', '生態造景': 'Rainforest and aquatic habitats', '生物標本': 'Natural history specimens', '參觀預約': 'Visits by appointment' },
  ja: { '特寵寄宿': 'エキゾチックペットのお預かり', '飼養設備與耗材': '飼育用品・消耗品', '生態造景': 'レイアウト水槽・テラリウム', '生物標本': '標本アート', '參觀預約': '見学予約' },
};

/* ---------- 成員：每位成員一組獨立輪播 ---------- */
const ARROW = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
function renderMembers(list) {
  $$('[data-members]').forEach((host) => {
    if (!list?.length) return;
    const full = host.dataset.members === 'full';
    // 後台資料和建置時的靜態內容相同時不重畫，避免多一次排版與重新載入圖片
    const sigs = list.map((m) => [m.slug, m.name, m.role, m.intro, ...(m.photos || []).slice(0, full ? 20 : 3).map((p) => p.id || p.src)].join('|'));
    const cur = $$('.member', host).map((a) => a.dataset.sig);
    if (!list.some((m) => m.fallback) && sigs.length === cur.length && sigs.every((x, i) => x === cur[i])) return;
    host.innerHTML = list.map((m) => {
      const photos = (m.photos || []).slice(0, full ? 20 : 3);
      const label = (UI.photosOf || '{name}').replace('{name}', m.name);
      const img = (p) => {
        if (p.id) return `<img src="${esc(media(p.id))}" alt="${esc(p.alt)}" width="${p.w || 800}" height="${p.h || 1000}" loading="lazy" decoding="async">`;
        const base = '/' + p.src.replace(/^\//, '').replace(/\.jpg$/, '');
        return `<img src="${esc(base)}-800.webp" srcset="${esc(base)}-480.webp 480w, ${esc(base)}-800.webp 800w, ${esc(base)}-1200.webp 1200w" sizes="(max-width: 960px) 92vw, 30vw" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async">`;
      };
      return `<article class="member" id="${esc(m.slug)}"><div class="carousel" data-carousel data-autoplay="${full && m.autoplay ? 'true' : 'false'}" role="region" aria-roledescription="carousel" aria-label="${esc(label)}">
<div class="carousel-track" tabindex="0">${photos.map((p, i) => `<figure class="carousel-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${photos.length}">${img(p)}</figure>`).join('')}</div></div>
${m.fallback ? `<span class="fallback-note" lang="${LANG === 'zh' ? 'zh-Hant' : LANG}">${esc(UI.fallback)}</span>` : ''}<${full ? 'h2' : 'h3'}>${esc(m.name)} <small>${esc(m.role || '')}</small></${full ? 'h2' : 'h3'}><p>${esc(m.intro || '')}</p></article>`;
    }).join('');
  });
  initCarousels();
}
function initCarousels() {
  $$('[data-carousel]').forEach((c) => {
    if (c.dataset.ready) return;
    c.dataset.ready = '1';
    const track = $('.carousel-track', c);
    const slides = $$('.carousel-slide', track);
    if (slides.length < 2) return;
    let i = 0, timer = 0;
    let paused = c.dataset.autoplay !== 'true' || reduce.matches;
    const bar = document.createElement('div');
    bar.className = 'carousel-bar';
    bar.innerHTML = `<button type="button" data-p aria-label="${esc(UI.prev)}">${ARROW('l')}</button><button type="button" data-n aria-label="${esc(UI.next)}">${ARROW('r')}</button><span class="carousel-count" aria-live="polite"></span>${c.dataset.autoplay === 'true' ? `<button type="button" data-t></button>` : ''}<button type="button" data-f>${esc(UI.full)}</button>`;
    c.after(bar);
    const count = $('.carousel-count', bar), tog = $('[data-t]', bar);
    const upd = () => { count.textContent = `${i + 1} / ${slides.length}`; if (tog) { tog.textContent = paused ? UI.play : UI.pause; tog.setAttribute('aria-pressed', String(!paused)); } };
    const go = (n, user) => { i = (n + slides.length) % slides.length; track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: reduce.matches ? 'auto' : 'smooth' }); upd(); if (user) stop(); };
    const tick = () => { clearTimeout(timer); if (!paused) timer = setTimeout(() => { if (!document.hidden && !c.matches(':hover') && !c.contains(document.activeElement)) go(i + 1); tick(); }, 4500); };
    const stop = () => { if (!paused && c.dataset.autoplay === 'true') { paused = true; upd(); clearTimeout(timer); } };
    $('[data-p]', bar).onclick = () => go(i - 1, true);
    $('[data-n]', bar).onclick = () => go(i + 1, true);
    if (tog) tog.onclick = () => { paused = !paused; upd(); tick(); };
    $('[data-f]', bar).onclick = () => openFull(slides, i, c.getAttribute('aria-label'));
    track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1, true); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1, true); } });
    let st; track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { const n = Math.round(track.scrollLeft / track.clientWidth); if (n !== i) { i = n; upd(); } }, 80); }, { passive: true });
    track.addEventListener('pointerdown', stop, { passive: true });
    upd(); tick();
  });
}
function openFull(slides, start, label) {
  let i = start;
  const d = document.createElement('dialog');
  d.className = 'carousel-dialog'; d.setAttribute('aria-label', label);
  const show = () => { const img = $('img', slides[i]); d.querySelector('figure').innerHTML = `<img src="${esc(img.currentSrc || img.src)}" alt="${esc(img.alt)}">`; d.querySelector('.n').textContent = `${i + 1} / ${slides.length}`; };
  d.innerHTML = `<figure></figure><div class="bar"><button type="button" data-p aria-label="${esc(UI.prev)}">${ARROW('l')}</button><span class="n"></span><button type="button" data-n aria-label="${esc(UI.next)}">${ARROW('r')}</button><button type="button" data-c>${esc(UI.close)}</button></div>`;
  document.body.append(d);
  $('[data-p]', d).onclick = () => { i = (i - 1 + slides.length) % slides.length; show(); };
  $('[data-n]', d).onclick = () => { i = (i + 1) % slides.length; show(); };
  $('[data-c]', d).onclick = () => d.close();
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') $('[data-n]', d).click(); if (e.key === 'ArrowLeft') $('[data-p]', d).click(); });
  d.addEventListener('close', () => d.remove());
  show(); d.showModal();
}

/* ---------- 圖鑑 ---------- */
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
const no = (n) => 'Pl. ' + (ROMAN[n] ?? String(n + 1));
const zukanHref = (s) => `${PREFIX[LANG]}/zukan/?s=${encodeURIComponent(s.slug)}`;
function plate(s, n, lead) {
  const art = s.images?.[0] ? `<img src="${esc(media(s.images[0].id))}" alt="${esc(s.images[0].alt)}" loading="lazy" style="max-height:${lead ? 18 : 11}rem;object-fit:contain">` : `<span class="sci-mark" lang="la">${esc(s.scientificName)}</span>`;
  return `<figure class="plate"><div class="art">${art}</div><figcaption><span><h3>${esc(s.name)}</h3><span class="sci" lang="la">${esc(s.scientificName)}</span></span><span class="no">${no(n)}</span></figcaption><a class="cover" href="${zukanHref(s)}"><span class="vh">${esc(s.name)}</span></a>${s._state ? `<span class="fallback-note">${esc(s._state.label)}</span>` : ''}</figure>`;
}
function renderZukanTeasers(list) {
  $$('[data-zukan-teaser]').forEach((sec) => {
    const host = $('[data-zukan-plates]', sec);
    if (!list?.length) { sec.hidden = true; return; }
    host.innerHTML = list.slice(0, 4).map((s, i) => plate(s, i)).join('');
    sec.hidden = sec.dataset.home ? !HOME[sec.dataset.home] : false;
  });
}
async function initZukanPage() {
  const listHost = $('[data-zukan-list]');
  if (!listHost) return;
  const slug = new URL(location).searchParams.get('s');
  let items = [];
  try { items = (await getJSON(`/api/public/species?lang=${LANG}`)).items; } catch { listHost.innerHTML = `<p class="empty">${esc(UI.netErr)}</p>`; return; }
  if (slug) {
    const s = items.find((x) => x.slug === slug);
    const det = $('[data-zukan-detail]');
    if (s) {
      $('[data-zukan-list-wrap]').hidden = true; $('[data-zukan-head]').hidden = true; det.hidden = false;
      const row = (k, v) => (v ? `<dt>${esc(UI[k])}</dt><dd>${esc(v)}</dd>` : '');
      document.title = `${s.name}｜${document.title.split('｜').pop()}`;
      const crumbs = $('.crumbs ol'); if (crumbs) { crumbs.lastElementChild.removeAttribute('aria-current'); crumbs.lastElementChild.innerHTML = `<a href="${PREFIX[LANG]}/zukan/">${crumbs.lastElementChild.textContent}</a>`; crumbs.insertAdjacentHTML('beforeend', `<li aria-current="page">${esc(s.name)}</li>`); }
      $('.wrap', det).innerHTML = `<p><a class="link-arrow link-back" href="${PREFIX[LANG]}/zukan/">${esc(UI.back)}</a></p>
<div class="two-col" style="margin-top:1.5rem"><div>${s.images?.[0] ? plate({ ...s, slug: s.slug }, items.indexOf(s), true).replace(/<a class="cover"[^]*?<\/a>/, '') : `<p class="no" style="font:italic 1rem var(--font-latin);color:#CDB383">${no(items.indexOf(s))}</p><p class="small">${esc(GROUP[LANG][s.group] || s.group || '')}</p>`}</div>
<div>${s.fallback ? `<span class="fallback-note">${esc(UI.fallback)}</span>` : ''}<h1 style="font-size:var(--fs-h2)">${esc(s.name)}</h1><p class="latin" style="font-size:1.25rem;color:var(--night-ink-2)" lang="la">${esc(s.scientificName)}</p>
${s.intro ? `<p class="lede">${esc(s.intro)}</p>` : ''}<dl class="facts">${row('family', s.family)}${row('origin', s.origin)}${row('habitat', s.habitat)}${row('diet', s.diet)}${row('size', s.size)}${row('behavior', s.behavior)}${row('conservation', s.conservation)}</dl>
<h2 style="font-size:1.2rem;margin-top:2.5rem">${esc(UI.sources)}</h2><ol class="sources">${(s.sources || []).map((x) => `<li><a href="${esc(x.url)}" rel="noopener nofollow">${esc(x.title)}</a></li>`).join('')}</ol></div></div>`;
      det.querySelector('h1').setAttribute('tabindex', '-1');
      return;
    }
  }
  const groups = [...new Set(items.map((s) => s.group).filter(Boolean))];
  const filters = $('[data-zukan-filters]');
  let cur = '';
  const draw = () => { const l = items.filter((s) => !cur || s.group === cur); listHost.innerHTML = l.length ? l.map((s) => plate(s, items.indexOf(s))).join('') : `<p class="empty">${esc(UI.zukanEmpty)}</p>`; };
  if (groups.length > 1) {
    filters.innerHTML = [`<button type="button" class="chip" aria-pressed="true" data-g="">${esc(UI.all)}</button>`, ...groups.map((g) => `<button type="button" class="chip" aria-pressed="false" data-g="${esc(g)}">${esc(GROUP[LANG][g] || g)}</button>`)].join('');
    filters.addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; cur = b.dataset.g; $$('[data-g]', filters).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); });
  }
  draw();
}
const GROUP = { zh: {}, en: { '爬蟲類': 'Reptiles', '兩棲類': 'Amphibians', '節肢動物': 'Arthropods', '魚類': 'Fish', '刺胞動物': 'Corals', '其他': 'Other' }, ja: { '爬蟲類': '爬虫類', '兩棲類': '両生類', '節肢動物': '節足動物', '魚類': '魚類', '刺胞動物': 'サンゴ', '其他': 'その他' } };

/* ---------- 商品與詢問清單 ---------- */
let LIST = store.get(LIST_KEY, []).filter((x) => x && typeof x.id === 'string').slice(0, 30);
const saveList = () => { store.set(LIST_KEY, LIST); updateList(); };
function productCard(p) {
  const inList = LIST.some((x) => x.id === p.id);
  const im = p.images?.[0];
  const img = im ? `<div class="ph"><img src="${esc(im.src || media(im.id))}" alt="${esc(im.alt)}" loading="lazy"></div>` : '';
  const btn = p.inquirable ? `<button class="btn btn-line" type="button" data-add="${esc(p.id)}">${esc(inList ? UI.added : UI.add)}</button>` : `<span class="na">${esc(UI.notInquirable)}</span>`;
  return `<article class="product">${img}${p.fallback ? `<span class="fallback-note">${esc(UI.fallback)}</span>` : ''}<div class="meta"><span>${esc(p.floor)}</span>${p.category ? `<span>${esc(p.category)}</span>` : ''}${p.status ? `<span>${esc(p.status)}</span>` : ''}${p._state ? `<span>${esc(p._state.label)}</span>` : ''}</div>
<h3>${esc(p.name)}</h3>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}${p.price ? `<p><strong>${esc(UI.price)}</strong>　${esc(p.price)}</p>` : ''}
${p.notice || p.species || p.spec ? `<details><summary>${esc(UI.notice)}</summary>${p.spec ? `<p>${esc(p.spec)}</p>` : ''}${p.species ? `<p>${esc(UI.species)}：${esc(p.species)}</p>` : ''}${p.notice ? `<p>${esc(p.notice)}</p>` : ''}</details>` : ''}
<div class="foot">${btn}</div></article>`;
}
let PRODUCTS = [];
async function initProducts() {
  const hosts = $$('[data-products-floor], [data-products-all], [data-featured]');
  if (!hosts.length) return;
  try { PRODUCTS = (await getJSON(`/api/public/products?lang=${LANG}`)).items; } catch { hosts.forEach((h) => { h.innerHTML = `<p class="empty">${esc(UI.netErr)}</p>`; }); return; }
  $$('[data-products-floor]').forEach((h) => { const l = PRODUCTS.filter((p) => p.floor === h.dataset.productsFloor); h.innerHTML = l.length ? l.map(productCard).join('') : `<p class="empty">${esc(UI.noItems)}</p>`; });
  const all = $('[data-products-all]');
  if (all) {
    const q = new URL(location).searchParams.get('floor');
    let floor = ['1F', '2F'].includes(q) ? q : '', cat = '';
    const filters = $('[data-product-filters]');
    const draw = () => {
      const cats = [...new Set(PRODUCTS.filter((p) => !floor || p.floor === floor).map((p) => p.category).filter(Boolean))];
      filters.innerHTML = ['', '1F', '2F'].map((f) => `<button type="button" class="chip" data-f="${f}" aria-pressed="${f === floor}">${esc(f || UI.all)}</button>`).join('') + (cats.length > 1 ? `<span style="width:1px;background:var(--line);margin-inline:.25rem"></span>` + cats.map((c) => `<button type="button" class="chip" data-c="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join('') : '');
      const l = PRODUCTS.filter((p) => (!floor || p.floor === floor) && (!cat || p.category === cat));
      all.innerHTML = l.length ? l.map(productCard).join('') : `<p class="empty">${esc(UI.noItems)}</p>`;
    };
    filters.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('f' in b.dataset) { floor = b.dataset.f; cat = ''; } else cat = cat === b.dataset.c ? '' : b.dataset.c; draw(); });
    draw();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const p = PRODUCTS.find((x) => x.id === b.dataset.add); if (!p || !p.inquirable) return;
    if (LIST.some((x) => x.id === p.id)) { const d = $('[data-list-drawer]'); if (d) { updateList(); d.showModal(); } return; }
    if (!LIST.some((x) => x.id === p.id)) { LIST.push({ id: p.id, name: p.name, qty: 1 }); saveList(); toast(`${p.name} → ${UI.list}`); }
    $$(`[data-add="${CSS.escape(p.id)}"]`).forEach((x) => { x.textContent = UI.added; });
  });
  initListDrawer();
}
function listMessage() {
  const name = (id, fb) => PRODUCTS.find((p) => p.id === id)?.name || fb;
  return `${UI.listMsgHead}\n${LIST.map((x, i) => `${i + 1}. ${name(x.id, x.name)} × ${x.qty}`).join('\n')}\n${UI.listMsgTail}`;
}
function updateList() {
  const n = LIST.reduce((a, x) => a + x.qty, 0);
  $$('[data-list-count]').forEach((el) => { el.textContent = n; });
  const fab = $('[data-open-list]'); if (fab) fab.hidden = !LIST.length && !$('[data-list-drawer]')?.open;
  const ul = $('[data-list-items]'); if (!ul) return;
  ul.innerHTML = LIST.map((x) => { const nm = PRODUCTS.find((p) => p.id === x.id)?.name || x.name; return `<li><span>${esc(nm)}</span><label class="vh" for="q-${esc(x.id)}">${esc(UI.qty)}</label><input id="q-${esc(x.id)}" type="number" min="1" max="99" value="${x.qty}" data-qty="${esc(x.id)}" inputmode="numeric"><button class="btn btn-quiet" type="button" data-rm="${esc(x.id)}">${esc(UI.remove)}</button></li>`; }).join('');
  $('[data-list-empty]').hidden = LIST.length > 0;
  $('[data-list-actions]').hidden = !LIST.length;
  $('#list-msg').value = listMessage();
  const lineId = String(SETTINGS['LINE ID'] || '').trim();
  const send = $('[data-line-send]');
  if (/^@?[A-Za-z0-9._-]{2,40}$/.test(lineId)) {
    send.href = `https://line.me/R/oaMessage/${encodeURIComponent(lineId.startsWith('@') ? lineId : '@' + lineId)}/?${encodeURIComponent($('#list-msg').value)}`;
    send.hidden = false; $('[data-line-how]').hidden = false; $('[data-noline-how]').hidden = true;
  } else { send.hidden = true; $('[data-line-how]').hidden = true; $('[data-noline-how]').hidden = false; }
}
function initListDrawer() {
  const d = $('[data-list-drawer]'); if (!d) return;
  $('[data-open-list]').onclick = () => { updateList(); d.showModal(); };
  $('[data-close-list]').onclick = () => d.close();
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', updateList);
  d.addEventListener('change', (e) => { const q = e.target.closest('[data-qty]'); if (q) { const it = LIST.find((x) => x.id === q.dataset.qty); if (it) { it.qty = Math.max(1, Math.min(99, Number(q.value) || 1)); saveList(); } } });
  d.addEventListener('click', (e) => { const r = e.target.closest('[data-rm]'); if (r) { LIST = LIST.filter((x) => x.id !== r.dataset.rm); saveList(); $$(`[data-add="${CSS.escape(r.dataset.rm)}"]`).forEach((x) => { x.textContent = UI.add; }); } });
  $('#list-msg').addEventListener('input', () => { const send = $('[data-line-send]'); if (!send.hidden) send.href = send.href.split('?')[0] + '?' + encodeURIComponent($('#list-msg').value); });
  $('[data-clear-list]').onclick = () => { LIST = []; saveList(); };
  // 清單裡已不再公開或不可詢問的品項自動移除
  LIST = LIST.filter((x) => PRODUCTS.some((p) => p.id === x.id && p.inquirable)); saveList();
}

/* ---------- 消息 ---------- */
const newsHref = (n) => `${PREFIX[LANG]}/news/?id=${encodeURIComponent(n.id)}`;
const newsLi = (n) => `<li><time datetime="${esc(n.date)}">${esc(n.date)}</time><span><a href="${newsHref(n)}">${esc(n.title)}</a>${n.pinned ? `<span class="pin">${esc(UI.pinned)}</span>` : ''}${n.fallback ? ` <span class="fallback-note">${esc(UI.fallback)}</span>` : ''}</span></li>`;
async function initNewsPage() {
  const host = $('[data-news-all]'); if (!host) return;
  const id = new URL(location).searchParams.get('id');
  let items = [];
  try { items = (await getJSON(`/api/public/news?lang=${LANG}`)).items; } catch { host.innerHTML = `<li><span></span><span class="empty">${esc(UI.netErr)}</span></li>`; return; }
  if (id) {
    const n = items.find((x) => x.id === id);
    if (n) {
      host.hidden = true;
      const a = $('[data-news-detail]'); a.hidden = false;
      document.title = `${n.title}｜${document.title.split('｜').pop()}`;
      a.innerHTML = `<p><a class="link-arrow link-back" href="${PREFIX[LANG]}/news/">${esc(UI.back)}</a></p>${n.fallback ? `<span class="fallback-note">${esc(UI.fallback)}</span>` : ''}<time datetime="${esc(n.date)}" class="latin">${esc(n.date)}</time><h2 tabindex="-1" style="margin:.5rem 0 1.5rem">${esc(n.title)}</h2>
${(n.images || []).map((m) => `<img src="${esc(media(m.id))}" alt="${esc(m.alt)}" style="border-radius:4px;margin-bottom:1rem">`).join('')}<div class="article-body prose">${esc(n.body || '')}</div>${n.link ? `<p style="margin-top:1.5rem"><a class="link-arrow" href="${esc(n.link)}" rel="noopener">${esc(n.link.replace(/^https:\/\//, '').slice(0, 60))}</a></p>` : ''}`;
      $('h2', a).focus({ preventScroll: true });
      return;
    }
  }
  host.innerHTML = items.length ? items.map(newsLi).join('') : `<li><span></span><span class="empty">${esc(UI.noItems)}</span></li>`;
}

/* ---------- 表單 ---------- */
function initForms() {
  $$('[data-inquiry-form]').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('[data-form-msg]', f), btn = $('button[type="submit"]', f);
    const fd = new FormData(f);
    const body = { type: fd.get('type'), name: fd.get('name') || '', contact: fd.get('contact') || '', message: fd.get('message') || '', website: fd.get('website') || '', consent: fd.get('consent') === 'on', lang: LANG };
    if (f.hasAttribute('data-with-list')) { body.items = LIST.map((x) => ({ id: x.id, qty: x.qty })); if (!body.message) body.message = $('#list-msg')?.value || ''; }
    const show = (text, kind) => { msg.hidden = false; msg.dataset.kind = kind; msg.textContent = text; msg.focus(); };
    // 先在瀏覽器檢查必填欄位，逐欄標示（伺服器仍會再驗證一次）
    $$('.field-err', f).forEach((x) => x.remove()); $$('[aria-invalid]', f).forEach((x) => x.removeAttribute('aria-invalid'));
    const bad = [];
    for (const [name, ok] of [['contact', body.contact.trim().length >= 4], ['message', !!body.message.trim() || !!body.items?.length], ['consent', body.consent]]) {
      if (ok) continue;
      const el = f.elements[name]; if (!el) continue;
      el.setAttribute('aria-invalid', 'true');
      const e = document.createElement('span'); e.className = 'field-err'; e.id = el.id + '-err'; e.textContent = name === 'consent' ? UI.consentReq : name === 'contact' && body.contact.trim() ? UI.contactShort : UI.required;
      el.setAttribute('aria-describedby', [el.getAttribute('aria-describedby'), e.id].filter(Boolean).join(' '));
      (el.closest('.field') || el.closest('.check')).append(e); bad.push(el);
    }
    if (bad.length) { bad[0].focus(); return; }
    btn.disabled = true; btn.textContent = UI.sending;
    try {
      const r = await api('/api/inquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        show(UI.sent, 'ok'); f.reset();
        if (body.items) { LIST = []; saveList(); const em = $('[data-list-empty]'); em.textContent = UI.sent; em.setAttribute('role', 'status'); em.tabIndex = -1; em.focus(); }
      }
      else show(j.error || UI.netErr, 'error');
    } catch { show(UI.netErr, 'error'); }
    btn.disabled = false; btn.textContent = btn.dataset.label || btn.textContent.replace(UI.sending, '') || '✓';
  }));
  $$('[data-inquiry-form] button[type="submit"]').forEach((b) => { b.dataset.label = b.textContent; });
  $$('[data-inquiry-form]').forEach((f) => f.addEventListener('submit', () => setTimeout(() => { const b = $('button[type="submit"]', f); if (!b.disabled) b.textContent = b.dataset.label; }, 0), true));
  $$('[data-use-composer]').forEach((b) => b.addEventListener('click', () => {
    const t = document.querySelector('[data-inquiry-form] textarea[name="message"]'); if (!t) return;
    t.value = $('#cp-out-text').value; t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' }); t.focus({ preventScroll: true });
  }));
  // 寄宿洽詢訊息產生器：只在瀏覽器內整理文字
  const c = $('[data-composer]');
  if (c) c.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (id) => (document.getElementById(id)?.value || '').trim();
    const err = $('[data-composer-error]', c);
    $$('.field-err', c).forEach((x) => x.remove()); $$('[aria-invalid]', c).forEach((x) => x.removeAttribute('aria-invalid'));
    const mark = (id, text) => { const el = document.getElementById(id); el.setAttribute('aria-invalid', 'true'); const e = document.createElement('span'); e.className = 'field-err'; e.id = id + '-err'; e.textContent = text; el.setAttribute('aria-describedby', e.id); el.closest('.field').append(e); return el; };
    const bad = [];
    if (!v('cp-species')) bad.push(mark('cp-species', UI.required));
    if (v('cp-in') && v('cp-out') && v('cp-out') < v('cp-in')) bad.push(mark('cp-out', UI.dateOrder));
    if (bad.length) { bad[0].focus(); return; }
    err.hidden = true;
    const lab = (id) => $(`label[for="${id}"]`).firstChild.textContent.trim();
    const lines = ['cp-name', 'cp-species', 'cp-count', 'cp-size', 'cp-in', 'cp-out', 'cp-feed', 'cp-care', 'cp-note', 'cp-contact'].filter((id) => v(id)).map((id) => `${lab(id)}：${v(id)}`);
    const head = { zh: '您好，我想洽詢特寵寄宿：', en: 'Hello, I would like to ask about exotic pet boarding:', ja: 'こんにちは。ペットのお預かりについて相談したいです：' }[LANG];
    $('#cp-out-text').value = `${head}\n${lines.join('\n')}`;
    $('[data-composer-result]', c).hidden = false;
    $('#cp-out-text').focus();
  });
}

/* ---------- 啟動 ---------- */
let HOME = {};
async function boot() {
  initChrome();
  initFloors();
  initForms();
  updateList();
  let data = null;
  try { data = await getJSON(`/api/public/bootstrap?lang=${LANG}`); } catch { /* 沒有資料時保留頁面上的預設內容 */ }
  if (data) {
    if (data.preview) bar(UI.preview, 'preview-bar');
    HOME = data.home || {};
    applySettings(data.settings || {}, data.settingsFallback);
    if (HOME.lede && $('[data-home-lede]')) $('[data-home-lede]').textContent = HOME.lede;
    $$('[data-home]').forEach((s) => { if (HOME[s.dataset.home] === false) s.hidden = true; });
    if (data.members?.length) renderMembers(data.members); else initCarousels();
    renderZukanTeasers(data.species);
    const ft = $('[data-featured]');
    if (ft) { ft.innerHTML = (data.featured || []).map(productCard).join(''); $('[data-featured-wrap]').hidden = !data.featured?.length || HOME.showProducts === false; }
    const nl = $('[data-news-latest]');
    if (nl) { nl.innerHTML = (data.news || []).map(newsLi).join(''); $('[data-news-wrap]').hidden = !data.news?.length || HOME.showNews === false; }
  } else initCarousels();
  await Promise.all([initProducts(), initZukanPage(), initNewsPage()]);
  updateList();
}
boot();
