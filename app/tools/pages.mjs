// 頁面模板（三語）。文字盡量沿用現行站已公開的句子，翻譯會自動取用現行站既有譯文。
import { T, U, CLIENT, pick, PREFIX, HTML_LANG, OG_LOCALE, LANG_NAME, LANG_FULL, LANGS } from './i18n.mjs';
import { buildingSection, fern, herb, mortar, gecko, specimen, beetle, coral, pawIcon } from './illustrations.mjs';
import { SITE_DEFAULTS, SERVICES_1F, SERVICES_2F } from '../src/schema.js';

export const ORIGIN = 'https://jijiapharmacy.com';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const D = SITE_DEFAULTS;
const landline = '02-2876-7992';
const landHref = 'tel:+886' + landline.replace(/\D/g, '').slice(1);
const landLabel = { zh: '市話', en: 'Landline', ja: '固定電話' };
const mobileLabel = { zh: '手機', en: 'Mobile', ja: '携帯電話' };
const phonePair = lang => `<a href="${landHref}">${landLabel[lang]} ${landline}</a><br><a href="${telHref}" data-tel>${mobileLabel[lang]} <span data-s="電話">${esc(D['電話'])}</span></a>`;
const telHref = 'tel:+886' + D['電話'].replace(/\D/g, '').slice(1);
const mapHref = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(D['地址'] + ' 吉佳藥局');

const ICON = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h3.2l1.6 4-2.1 1.3a11 11 0 0 0 7.5 7.5l1.3-2.1 4 1.6V19a1.6 1.6 0 0 1-1.7 1.6A16.3 16.3 0 0 1 3.4 5.2 1.6 1.6 0 0 1 5 3.5Z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h16v10.5H9.5L5.5 19.5V16H4Z"/><path d="M8 10.5h8"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/></svg>',
};

/* ---------- 路由 ---------- */
export const PAGES = ['home', 'pharmacy', 'nature', 'boarding', 'zukan', 'members', 'products', 'news', 'about', 'contact', 'privacy'];
export const pathOf = (page, lang) => `${PREFIX[lang]}/${page === 'home' ? '' : page + '/'}`;
export const LEGACY = { 'index.html': 'home', 'pharmacy.html': 'pharmacy', 'nature.html': 'nature', 'boarding.html': 'boarding', 'products.html': 'products', 'news.html': 'news', 'about.html': 'about', 'contact.html': 'contact', 'privacy.html': 'privacy' };
const NAV_SHORT = {
  pharmacy: { zh: '藥局服務', en: 'Pharmacy', ja: '薬局' }, nature: { zh: '二樓自然空間', en: 'Upstairs', ja: '2階' }, zukan: { zh: '生態圖鑑', en: 'Field guide', ja: '図鑑' },
  members: { zh: '吉佳成員', en: 'Our cats', ja: '猫たち' }, products: { zh: '商品導覽', en: 'Catalog', ja: '商品' }, news: { zh: '最新消息', en: 'News', ja: 'お知らせ' },
  about: { zh: '關於吉佳', en: 'About', ja: '吉佳について' }, contact: { zh: '聯絡與交通', en: 'Contact', ja: 'アクセス' },
};
const NAV = ['pharmacy', 'nature', 'zukan', 'members', 'products', 'news', 'about', 'contact'];

/* ---------- 共用片段 ---------- */
function header(lang, page) {
  const L = (v) => pick(v, lang);
  const nav = NAV.map((p) => `<li><a href="${pathOf(p, lang)}"${p === page ? ' aria-current="page"' : ''}>${esc(L(NAV_SHORT[p] || U[p]))}</a></li>`).join('');
  const langs = LANGS.map((l) => `<a href="${pathOf(page === '404' ? 'home' : page, l)}" hreflang="${HTML_LANG[l]}" lang="${HTML_LANG[l]}" data-set-lang="${l}" aria-label="${LANG_FULL[l]}"${l === lang ? ' aria-current="true"' : ''}><span class="l-full">${LANG_NAME[l]}</span><span class="l-short" aria-hidden="true">${{ zh: '中', en: 'EN', ja: '日' }[l]}</span></a>`).join('');
  return `<a class="skip" href="#main">${esc(L(U.skip))}</a>
<div class="notice-bar" id="notice" hidden><div class="wrap" data-s="全站公告"></div></div>
<header class="site-header"><div class="wrap">
<a class="brand" href="${pathOf('home', lang)}"><img src="/assets/brand-mark-72.webp" alt="" width="36" height="37"><span class="brand-name"><b>${lang === 'ja' ? '吉佳薬局' : '吉佳藥局'}</b><span>JIJIA PHARMACY</span></span><span class="vh">${lang === 'zh' ? '' : esc(L(U.brand)) + '，'}${esc(L(U.home))}</span></a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav"><span class="bars" aria-hidden="true"></span><span class="t">${esc(L(U.menu))}</span></button>
<nav class="nav" id="nav" aria-label="${esc(L(U.mainNav))}"><ul>${nav}</ul></nav>
<div class="lang" role="group" aria-label="${esc(L(U.langNav))}">${langs}</div>
</div></header>`;
}

function footer(lang) {
  const L = (v) => pick(v, lang);
  const link = (p) => `<li><a href="${pathOf(p, lang)}">${esc(L(U[p]))}</a></li>`;
  return `<footer class="site-footer"><div class="wrap">
<div class="grid">
<div><a class="brand" href="${pathOf('home', lang)}"><img src="/assets/brand-mark-72.webp" alt="" width="36" height="37" loading="lazy"><span class="brand-name"><b>${lang === 'ja' ? '吉佳薬局' : '吉佳藥局'}</b><span>JIJIA PHARMACY</span></span></a>
<p style="margin-top:1rem">${esc(D['地址'])}<br>${phonePair(lang)}</p>
<p class="small" style="color:#B4B6AA">${esc(L(U.footerNote))}</p></div>
<div><h2>${esc(L(U.floor1))}</h2><ul>${link('pharmacy')}${link('products')}</ul></div>
<div><h2>${esc(L(U.floor2))}</h2><ul>${link('nature')}${link('boarding')}${link('zukan')}</ul></div>
<div><h2>吉佳</h2><ul>${link('members')}${link('news')}${link('about')}${link('contact')}${link('privacy')}</ul>
<ul data-social style="margin-top:.75rem"><li data-if="Instagram連結"><a data-href="Instagram連結" href="${D['Instagram連結']}" rel="noopener">Instagram ↗</a></li><li data-if="Threads連結"><a data-href="Threads連結" href="${D['Threads連結']}" rel="noopener">Threads ↗</a></li><li data-if="Facebook連結" hidden><a data-href="Facebook連結" href="#" rel="noopener">Facebook ↗</a></li></ul></div>
</div>
<div class="legal"><span>© <span class="year">2026</span> 吉佳藥局 JIJIA PHARMACY</span><span data-entities></span></div>
</div></footer>`;
}

function layout({ lang, page, title, desc, body, jsonld = [], noindex = false, night = false }) {
  const L = (v) => pick(v, lang);
  const full = page === 'home' ? title : `${title}｜${L(U.brand)}`;
  const url = ORIGIN + pathOf(page, lang);
  const alts = page === '404' ? '' : LANGS.map((l) => `<link rel="alternate" hreflang="${HTML_LANG[l]}" href="${ORIGIN + pathOf(page, l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${ORIGIN + pathOf(page, 'zh')}">`;
  const ui = {};
  for (const [k, v] of Object.entries(CLIENT)) ui[k] = v.zh !== undefined ? v[lang] : Object.fromEntries(Object.entries(v).map(([kk, vv]) => [kk, vv[lang]]));
  const crumbs = page === 'home' || page === '404' ? [] : [{ '@type': 'ListItem', position: 1, name: L(U.home), item: ORIGIN + pathOf('home', lang) }, { '@type': 'ListItem', position: 2, name: title, item: url }];
  if (crumbs.length) jsonld = [...jsonld, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs }];
  return `<!doctype html>
<html lang="${HTML_LANG[lang]}" data-lang="${lang}" data-page="${page}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
${alts}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(L(U.brand))}"><meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${OG_LOCALE[lang]}"><meta property="og:image" content="${ORIGIN}/assets/og-image.png">
<meta name="theme-color" content="${night ? '#183D32' : '#F7F4ED'}">
<link rel="icon" href="/assets/favicon-64.png" type="image/png"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="stylesheet" href="/fonts/fonts.css?v=__V__">
<link rel="stylesheet" href="/css/site.css?v=__V__">
<script type="module" src="/js/site.js?v=__V__"></script>
<script type="application/json" id="ui">${JSON.stringify(ui).replace(/</g, '\\u003c')}</script>
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body${night ? ' class="night-page"' : ''}>
${header(lang, page)}
<main id="main" tabindex="-1">
${page !== 'home' && page !== '404' ? `<nav class="crumbs wrap" aria-label="breadcrumb" style="padding-top:1.25rem"><ol><li><a href="${pathOf('home', lang)}">${esc(L(U.home))}</a></li><li aria-current="page">${esc(title)}</li></ol></nav>` : ''}
${body}
</main>
${footer(lang)}
</body>
</html>`;
}

const status = (key, lang) => `<span class="status" data-svc="${esc(key)}" data-s="${esc(D[key])}">${esc(pick(CLIENT.statuses[D[key]], lang))}</span>`;
const svcRow = (key, label, lang) => `<li><span>${esc(pick(label, lang))}</span>${status(key, lang)}</li>`;

/* 店面木牌：營業資訊 */
function plaque(lang) {
  const L = (v) => pick(v, lang);
  return `<div class="plaque" role="region" aria-label="${esc(L(U.visit))}">
<div class="stamp" data-stamp data-state="${esc(D['營業狀態'])}"><span data-s-state>${esc(L(CLIENT.siteStates[D['營業狀態']]))}</span></div>
<dl><dt>${esc(L(U.hours))}</dt><dd><span data-s="營業時間">${esc(D['營業時間'])}</span> <small data-when-preopen>（${esc(L(U.afterOpen))}）</small></dd>
<div data-if="藥師服務時段" hidden><dt style="margin-top:.5rem">${esc(L(U.pharmacistHours))}</dt><dd data-s="藥師服務時段"></dd></div></dl>
<dl class="addr"><dt>${esc(L(U.address))}</dt><dd><span lang="zh-Hant-TW" data-s="地址">${esc(D['地址'])}</span> <button type="button" class="copy-addr" data-copy-addr>${esc(L(U.copyAddr))}</button></dd></dl>
<div class="actions" style="max-width:22rem">
<a class="btn btn-solid" href="${landHref}">${ICON.phone}<span>${landLabel[lang]} ${landline}</span></a>
<a class="btn btn-line" href="${telHref}" data-tel><span>${mobileLabel[lang]} <span data-s="電話">${esc(D['電話'])}</span></span></a>
<a class="btn btn-line" data-line hidden href="#" rel="noopener">${ICON.chat}${esc(L(U.line))}</a>
<a class="btn btn-line" href="${mapHref}" data-map rel="noopener">${ICON.pin}${esc(L(U.directions))}</a>
</div></div>`;
}

const cta = (lang) => {
  const L = (v) => pick(v, lang);
  return `<section class="section rule-top"><div class="wrap visit">
<div><h2>${esc(L(T('你的下一站，吉佳。')))}</h2><p class="lede">${esc(L(T('領藥、選物、寄宿或參觀，歡迎先與我們聯絡，再安排這次來訪。')))}</p>
<dl class="info-list" style="margin-top:1.5rem;max-width:34rem"><dt>${esc(L(U.address))}</dt><dd><span lang="zh-Hant-TW" data-s="地址">${esc(D['地址'])}</span>${lang !== 'zh' ? '<br><span lang="en" class="small">No. 746, Sec. 6, Zhongshan N. Rd., Shilin Dist., Taipei City</span>' : ''}</dd><dt>${esc(L(U.hours))}</dt><dd data-s="營業時間">${esc(D['營業時間'])}</dd></dl>
<div class="hero-links" style="margin-top:1.5rem"><a class="btn btn-solid" href="${landHref}">${ICON.phone}${esc(L(U.call))}</a><a class="btn btn-line" href="${mapHref}" data-map rel="noopener">${ICON.pin}${esc(L(U.directions))}</a><a class="btn btn-quiet" href="${pathOf('contact', lang)}">${esc(L(U.contact))}</a></div></div>
<div class="art" aria-hidden="true">${herb({ id: 'cta-hb-' + lang })}</div></div></section>`;
};

/* ---------- 首頁 ---------- */
function home(lang, seed) {
  const L = (v) => pick(v, lang);
  const h1 = { zh: ['在日常裡，照顧健康。', '在生活裡，探索生命。'], en: ['Care for your health, day to day.', 'Explore life, as you live it.'], ja: ['日々の暮らしで、健康を。', '暮らしのなかで、いのちを探る。'] }[lang];
  T('在日常裡，照顧健康。', 'Care for your health, day to day.', '日々の暮らしで、健康を。');
  T('在生活裡，探索生命。', 'Explore life, as you live it.', '暮らしのなかで、いのちを探る。');
  const lede = T('一樓是社區藥局，二樓是自然與特寵生活空間。士林中山北路六段，一棟兩層樓的店。', 'A community pharmacy on the ground floor, a nature and exotic-pet space upstairs: one two-storey shop on Zhongshan North Road, Shilin.', '1階は地域の薬局、2階は自然とエキゾチックペットのフロア。士林・中山北路六段にある2階建てのお店です。');
  const panel1 = `<div class="floor-panel" role="tabpanel" id="panel-1f" aria-labelledby="tab-1f" data-floor-panel="1f"><div class="wrap inner">
<div><span class="floor-tag" aria-hidden="true">1F</span><h2>${esc(L(T('熟悉的街角，多一份安心。')))}</h2><p class="lede">${esc(L(T('從每一次領藥，到日常保健的選擇，讓專業的藥事照護，走進你的生活。')))}</p></div>
<div><ul class="svc">${svcRow('處方箋與慢箋', T('處方箋與慢箋洽詢'), lang)}${svcRow('用藥諮詢', T('藥師用藥衛教'), lang)}${svcRow('保健食品', T('保健食品導覽'), lang)}${svcRow('居家醫材', T('居家照護用品與醫材'), lang)}</ul>
<p class="small" style="margin-top:1.25rem">${esc(L(T('吉佳藥局目前仍在籌備中，實際開幕日期、藥事服務及二樓開放項目，將於確認後公告。')))}</p>
<a class="link-arrow" href="${pathOf('pharmacy', lang)}">${esc(L(T('了解藥局服務')))}</a></div></div></div>`;
  const panel2 = `<div class="floor-panel zone-night" role="tabpanel" id="panel-2f" aria-labelledby="tab-2f" data-floor-panel="2f" hidden><div class="wrap inner">
<div><span class="floor-tag" aria-hidden="true">2F</span><h2>${esc(L(T('往上一步，走進另一個小世界。')))}</h2><p class="lede">${esc(L(T('特寵・雨林・生命科學美學。保留一點時間，慢慢觀察生命。')))}</p></div>
<div><ul class="svc" data-open2f></ul><p class="empty" data-open2f-empty>${esc(L(CLIENT.closed2f))}</p>
<p class="small" style="margin-top:1.25rem">${esc(L(T('二樓為特寵用品、寄宿洽詢、造景與標本空間，不提供動物疾病診斷、處方或獸醫醫療服務。')))}</p>
<a class="link-arrow" href="${pathOf('nature', lang)}">${esc(L(T('探索自然空間')))}</a></div></div></div>`;
  const ld = { '@context': 'https://schema.org', '@type': ['Pharmacy', 'LocalBusiness'], '@id': ORIGIN + '/#store', name: '吉佳藥局 JIJIA PHARMACY', url: ORIGIN + pathOf('home', lang), logo: ORIGIN + '/assets/brand-mark.png', image: ORIGIN + '/assets/og-image.png', telephone: [landHref.slice(4), telHref.slice(4)],
    address: { '@type': 'PostalAddress', streetAddress: '中山北路六段746號', addressLocality: '士林區', addressRegion: '臺北市', addressCountry: 'TW' }, sameAs: [D['Instagram連結'], D['Threads連結']] };
  return layout({ lang, page: 'home', title: L(U.brand) + '｜' + L(T('在日常裡，照顧健康。在生活裡，探索生命。', 'Care for your health, day to day. Explore life, as you live it.', '日々の暮らしで、健康を。暮らしのなかで、いのちを探る。')),
    desc: L(lede), jsonld: [ld], body: `
<div data-floor-root data-floor="1f">
<section class="hero" aria-labelledby="hero-title"><div class="wrap hero-grid">
<div class="hero-copy"><h1 id="hero-title"><span class="l1">${esc(h1[0])}</span><span class="l2">${esc(h1[1])}</span></h1>
<p class="lede" data-home-lede>${esc(L(lede))}</p>
<div class="hero-links"><a class="link-arrow" href="${pathOf('pharmacy', lang)}">${esc(L(U.pharmacy))}</a><a class="link-arrow" href="?floor=2f#floors" data-goto-2f>${esc(L(T('探索二樓', 'Go upstairs', '2階へ')))}</a></div></div>
<div class="hero-switch"><p class="switch-label" id="sw-label">${esc(L(U.chooseFloor))}</p><p class="vh" aria-live="polite" data-floor-live data-1f="${esc(L(U.floor1) + '：' + L(U.floor1Name))}" data-2f="${esc(L(U.floor2) + '：' + L(U.floor2Name))}"></p>
<div class="floor-switch" role="tablist" aria-labelledby="sw-label"><button type="button" role="tab" id="tab-1f" aria-controls="panel-1f" aria-selected="true" data-floor-btn="1f"><b>1F</b>${esc(L(U.floor1Name))}</button><button type="button" role="tab" id="tab-2f" aria-controls="panel-2f" aria-selected="false" tabindex="-1" data-floor-btn="2f"><b>2F</b>${esc(L(T('自然空間')))}</button></div></div>
<div class="plaque-band">${plaque(lang)}</div>
<figure class="hero-art">${buildingSection({ id: 'hero-sec', title: L(T('吉佳藥局建築剖面插畫：一樓藥局，樓梯上坐著一隻貓，二樓是自然展示空間', 'Cross-section illustration of Jijia: the pharmacy downstairs, a cat on the stairs, a nature display upstairs', '吉佳の断面イラスト：1階は薬局、階段に猫、2階は自然の展示スペース')) })}<figcaption>${esc(L(U.illus))}</figcaption></figure>
</div></section>
<section class="floor-panels" id="floors" aria-label="${esc(L(U.chooseFloor))}">${panel1}${panel2}</section>
</div>
<section class="section zone-night" aria-labelledby="zk-h"><div class="wrap">
<div class="section-head"><h2 id="zk-h">${esc(L(T('二樓，一座小小的自然典藏室', 'Upstairs, a small cabinet of natural history', '2階は、小さな自然の標本室')))}</h2><p>${esc(L(T('從缸體、光線到陸地與水域，探索微型生態的層次。歡迎洽詢造景需求。')))}</p></div>
<div class="plates cabinet">
${[[gecko, T('爬蟲', 'Reptiles', '爬虫類'), 'Reptilia'], [fern, T('蕨類與植栽', 'Ferns and plants', 'シダと植物'), 'Pteridophyta'], [specimen, T('標本', 'Specimens', '標本'), 'Specimina'], [beetle, T('昆蟲', 'Insects', '昆虫'), 'Insecta']].map(([fn, name, latin], i) => `<figure class="plate"><div class="art" aria-hidden="true">${fn({ id: `cab-${i}-${lang}` })}</div><figcaption><span><h3>${esc(L(name))}</h3><span class="sci" lang="la">${latin}</span></span><span class="no">Pl. ${['I', 'II', 'III', 'IV'][i]}</span></figcaption></figure>`).join('')}
</div>
<p class="small" style="margin-top:1rem">${esc(L(T('插畫為原創線稿，不是實景照片或實際庫存。', 'Illustrations are original line drawings, not photos of the shop or its stock.', 'イラストはオリジナルの線画で、店舗や在庫の写真ではありません。')))}</p>
<div data-home="showZukan" data-zukan-teaser data-keep-section hidden style="margin-top:3rem"><h3 style="font-size:var(--fs-h3);margin-bottom:1.25rem">${esc(L(T('生態圖鑑', 'Field guide', '生き物図鑑')))}</h3><div class="plates" data-zukan-plates></div></div>
<div class="hero-links" style="margin-top:2rem"><a class="link-arrow" href="${pathOf('nature', lang)}">${esc(L(T('探索自然空間')))}</a><a class="link-arrow" href="${pathOf('zukan', lang)}">${esc(L(T('打開整本圖鑑', 'Open the field guide', '図鑑をひらく')))}</a></div></div></section>
<section class="section" data-home="showMembers" aria-labelledby="mb-h"><div class="wrap">
<div class="section-head"><h2 id="mb-h">${esc(L(T('吉佳的貓咪團隊')))}</h2><p>${esc(L(T('董事長吉多、經理喜多、店長嚕嚕，還有副店長歐嚕嚕。','Meet Jiduo, Xiduo, Lulu and our assistant store manager, Oululu.','会長のジードゥオ、マネージャーのシードゥオ、店長のルル、そして副店長のオウルルです。')))}</p></div>
<div class="members" data-members="compact">${membersStatic(seed.members, lang, false)}</div>
<p class="small" style="margin-top:1.5rem">${esc(L(T('以上為貓咪的趣味職稱。是否在店、活動範圍及是否開放互動，以現場公告與工作人員指引為準；請尊重牠們的休息，不要自行餵食。')))}</p></div></section>
<section class="section zone-paper" data-home="showProducts" data-featured-wrap hidden aria-labelledby="ft-h"><div class="wrap">
<div class="section-head"><h2 id="ft-h">${esc(L(T('從你的需要，找到合適的選擇。')))}</h2><p>${esc(L(T('先認識商品類別與服務，再和我們聊聊。目前為目錄展示，不提供線上購物；實際品牌、品項、價格與供應情況，請洽門市。')))}</p></div>
<div class="products" data-featured></div><p style="margin-top:2rem"><a class="link-arrow" href="${pathOf('products', lang)}">${esc(L(T('查看全部商品與服務 →')).replace(' →', ''))}</a></p></div></section>
<section class="section" data-home="showNews" data-news-wrap hidden aria-labelledby="nw-h"><div class="wrap two-col">
<div><h2 id="nw-h">${esc(L(U.news))}</h2></div><div><ul class="news-list" data-news-latest></ul><p style="margin-top:1.5rem"><a class="link-arrow" href="${pathOf('news', lang)}">${esc(L(T('所有消息', 'All news', 'お知らせ一覧')))}</a></p></div></div></section>
${cta(lang)}` });
}

/* 成員（靜態先畫出真實照片，前端再依後台資料更新） */
export function membersStatic(members, lang, full) {
  return members.map((m) => {
    const tr = lang !== 'zh' && m.translations?.[lang]?.reviewed ? m.translations[lang] : {};
    const name = tr.name || m.name, role = tr.role || m.role, intro = tr.intro || m.intro;
    const photos = m.photos;
    const label = pick(CLIENT.photosOf, lang).replace('{name}', name);
    const sig = [m.slug, name, role, intro, ...photos.map((p) => p.id || p.src)].join('|');
    return `<article class="member" id="${esc(m.slug)}" data-sig="${esc(sig)}"><div class="carousel" data-carousel data-autoplay="${m.autoplay ? 'true' : 'false'}" role="region" aria-roledescription="carousel" aria-label="${esc(label)}">
<div class="carousel-track">${photos.map((p, i) => `<figure class="carousel-slide" aria-hidden="${i !== 0}" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${photos.length}"><img src="/${esc(p.src)}" width="${p.w}" height="${p.h}" alt="${esc((lang !== 'zh' && m.translations?.[lang]?.reviewed && p.alt[lang]) || p.alt.zh)}" ${full && i === 0 && m === members[0] ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`).join('')}</div></div>
<${full ? 'h2' : 'h3'}>${esc(name)} <small>${esc(role)}</small></${full ? 'h2' : 'h3'}><p>${esc(intro)}</p></article>`;
  }).join('');
}

/* ---------- 藥局 ---------- */
function pharmacy(lang) {
  const L = (v) => pick(v, lang);
  const svc = (key, title, body) => `<li><span><strong style="color:var(--accent)">${esc(L(title))}</strong><span class="svc-desc">${esc(L(body))}</span></span>${status(key, lang)}</li>`;
  return layout({ lang, page: 'pharmacy', title: L(U.pharmacy), desc: L(T('吉佳藥局以社區服務為起點，規劃提供處方箋調劑、慢性病連續處方箋、用藥諮詢、日常保健及居家照護用品。來店前，歡迎先確認藥品備貨、服務時段與實際可提供的項目。')), body: `
<header class="page-head"><div class="wrap grid"><div><span class="floor-tag" aria-hidden="true">1F</span><h1>${esc(L(T('讓每一次領藥與保健選擇，都有清楚的專業說明。')))}</h1>
<p class="lede" style="margin-top:1.25rem">${esc(L(T('吉佳藥局以社區服務為起點，規劃提供處方箋調劑、慢性病連續處方箋、用藥諮詢、日常保健及居家照護用品。來店前，歡迎先確認藥品備貨、服務時段與實際可提供的項目。')))}</p></div>
<div class="art" aria-hidden="true">${mortar({ id: 'ph-mt-' + lang })}</div></div></header>
<section class="section"><div class="wrap two-col"><div><h2>${esc(L(T('藥局服務')))}</h2><p class="small" style="margin-top:1rem">${esc(L(T('吉佳藥局目前仍在籌備中，實際開幕日期、藥事服務及二樓開放項目，將於確認後公告。')))}</p></div>
<ul class="svc" style="grid-template-columns:1fr">
${svc('處方箋與慢箋', T('處方箋與慢箋洽詢'), T('洽詢處方箋調劑與慢性病連續處方箋的領藥流程。來店前可先電話確認藥品備貨及藥師服務時段；服務是否開放，以此處標示為準。'))}
${svc('用藥諮詢', T('藥師用藥衛教'), T('從生活習慣、營養補充需求到現有用藥，和藥師一起了解適合自己的保健選擇。以正確用藥與注意事項為核心，不保證療效。'))}
${svc('保健食品', T('保健食品導覽'), T('維生素、礦物質、益生菌、魚油等類別，以成分、標示與使用情境作資訊導覽。保健食品不能取代均衡飲食、藥物或醫療。'))}
${svc('居家醫材', T('居家照護用品與醫材'), T('血壓計、體溫計與日常照護耗材。選購前洽詢產品規格、使用方式與供貨情況。'))}
</ul></div>
<div class="wrap" style="margin-top:2.5rem"><div class="note"><strong class="t">${esc(L(T('本網站不提供藥品線上購買、付款或寄送')))}</strong><p>${esc(L(T('處方藥與一般藥品僅提供資訊與到店諮詢，網站上沒有購物車或線上結帳。保健食品與居家照護用品也請洽門市了解供應情況。')))}</p></div></div></section>
<section class="section zone-paper"><div class="wrap">
<div class="section-head"><h2>${esc(L(T('領藥前，先問一聲。')))}</h2><p>${esc(L(T('以下為服務開放後的建議流程；開放前請以頁面上的服務狀態為準。')))}</p></div>
<ol class="steps"><li><h3>${esc(L(T('電話或私訊詢問')))}</h3><p>${esc(L(T('告訴我們藥品或處方內容，以及希望領取的日期。')))}</p></li><li><h3>${esc(L(T('門市確認備貨與時段')))}</h3><p>${esc(L(T('確認藥品是否常備、需要備藥多久，以及藥師在場的時段。')))}</p></li><li><h3>${esc(L(T('攜帶處方箋到店')))}</h3><p>${esc(L(T('依處方箋及藥師說明領藥，並取得用藥說明；領藥時間與次數依處方箋及健保規範，藥師會協助說明。')))}</p></li></ol>
<dl class="info-list" style="margin-top:2.5rem;max-width:40rem"><dt>${esc(L(U.pharmacistHours))}</dt><dd><span data-s="藥師服務時段" data-empty="${esc(L(T('確認後公告')))}">${esc(L(T('確認後公告')))}</span></dd><dt>${esc(L(T('電話洽詢')))}</dt><dd>${phonePair(lang)}</dd></dl>
<p class="small" style="margin-top:1rem">${esc(L(T('請不要在電話、訊息或網站上提供身分證字號、健保卡號等不必要的敏感資料，到店時再由藥師核對。')))}</p></div></section>
<section class="section"><div class="wrap two-col"><div><h2>${esc(L(T('用藥或保健諮詢前，可以先準備。')))}</h2></div>
<ul class="checklist"><li>${esc(L(T('目前使用中的藥品與保健食品清單（或包裝照片）')))}</li><li>${esc(L(T('過去的過敏或不適經驗')))}</li><li>${esc(L(T('想了解的問題與日常飲食、作息狀況')))}</li><li>${esc(L(T('使用對象（本人、長輩或孩子）與年齡')))}</li></ul></div></section>
<section class="section zone-paper"><div class="wrap"><div class="section-head"><h2>${esc(L(T('保健與居家照護類別')))}</h2><p>${esc(L(T('以下為類別導覽，不代表庫存或價格。實際品牌、品項與供應情況，請洽門市。')))}</p></div>
<div class="products" data-products-floor="1F"><p class="empty">${esc(L(CLIENT.loading))}</p></div>
<p style="margin-top:2rem"><a class="link-arrow" href="${pathOf('products', lang)}?floor=1F">${esc(L(T('查看 1F 全部項目', 'See everything on the ground floor', '1階の品目をすべて見る')))}</a></p></div></section>
${cta(lang)}` });
}

/* ---------- 二樓 ---------- */
function nature(lang) {
  const L = (v) => pick(v, lang);
  const svc = (key, title, body, link, linkText) => `<li><span><strong>${esc(L(title))}</strong><span class="svc-desc">${esc(L(body))}</span>${link ? `<a class="link-arrow" style="font-size:var(--fs-small)" href="${link}">${esc(L(linkText))}</a>` : ''}</span>${status(key, lang)}</li>`;
  return layout({ lang, page: 'nature', night: true, title: L(U.nature), desc: L(T('吉佳的二樓規劃結合特殊寵物飼育用品、寄宿洽詢、生態造景及生物標本美學。從對物種生活需求的理解出發，提供更有條理的環境規劃與展示體驗。各項服務依實際開放狀態與法令許可公告。')), body: `
<div class="zone-night">
<header class="page-head zone-night"><div class="wrap grid"><div><span class="floor-tag" aria-hidden="true">2F</span><h1>${esc(L(T('在日常生活裡，保留一處認識自然的角落。')))}</h1>
<p class="lede" style="margin-top:1.25rem">${esc(L(T('吉佳的二樓規劃結合特殊寵物飼育用品、寄宿洽詢、生態造景及生物標本美學。從對物種生活需求的理解出發，提供更有條理的環境規劃與展示體驗。各項服務依實際開放狀態與法令許可公告。')))}</p></div>
<div class="art" aria-hidden="true">${fern({ id: 'nt-fn-' + lang })}</div></div></header>
<section class="section"><div class="wrap two-col"><div><h2>${esc(L(T('二樓的五個角落', 'Five corners upstairs', '2階の5つのコーナー')))}</h2><p class="small" style="margin-top:1rem">${esc(L(T('吉佳藥局目前仍在籌備中，實際開幕日期、藥事服務及二樓開放項目，將於確認後公告。')))}</p></div>
<ul class="svc" style="grid-template-columns:1fr">
${svc('特寵寄宿', T('特寵寄宿洽詢'), T('依物種與個體需求，討論寄宿環境、溫濕度管理與餵食安排。先了解你的夥伴，再評估是否能提供合適的照顧。'), pathOf('boarding', lang), T('寄宿須知與洽詢', 'Boarding guide and inquiry', 'お預かりの案内と相談'))}
${svc('飼養設備與耗材', T('飼養設備與耗材'), T('缸體、照明、加熱、溫濕度量測、底材與日常耗材，依飼養物種討論配置。'), pathOf('products', lang) + '?floor=2F', T('看 2F 商品導覽', 'Upstairs catalog', '2階の商品案内'))}
${svc('生態造景', T('雨林與水陸造景'), T('從缸體、光線到陸地與水域，探索微型生態的層次。歡迎洽詢造景需求。'))}
${svc('生物標本', T('生物標本藝術'), T('昆蟲、骨骼、浸製等合法來源的標本展示與客製洽詢，留下生命的結構與細節。'))}
${svc('參觀預約', T('預約參觀'), T('先聯絡確認開放時段與參觀人數，再安排來訪。'), pathOf('contact', lang), T('聯絡預約', 'Contact us to book', '予約の連絡'))}
</ul></div></section>
<section class="section rule-top" data-zukan-teaser hidden><div class="wrap"><div class="section-head"><h2>${esc(L(T('生態圖鑑', 'Field guide', '生き物図鑑')))}</h2><p>${esc(L(T('二樓常見的生物，一張一張認識。每一筆資料都附上可查證的來源。', 'Meet the animals you may find upstairs, one plate at a time. Every entry lists sources you can check.', '2階で出会える生き物を、一枚ずつ紹介します。どの項目にも確認できる出典を付けています。')))}</p></div>
<div class="plates" data-zukan-plates></div><p style="margin-top:2rem"><a class="link-arrow" href="${pathOf('zukan', lang)}">${esc(L(T('打開整本圖鑑', 'Open the field guide', '図鑑をひらく')))}</a></p></div></section>
<section class="section rule-top"><div class="wrap"><div class="section-head"><h2>${esc(L(T('造景與標本，從一次洽詢開始。')))}</h2><p>${esc(L(T('造景與標本以個案洽詢與估價為主，不設一般購物流程。實際工期與費用依尺寸、材質、法令與工法而定。')))}</p></div>
<ol class="steps"><li><h3>${esc(L(T('提供需求')))}</h3><p>${esc(L(T('造景可提供預定尺寸、空間照片與展示需求；標本請說明想保存的對象與用途。')))}</p></li><li><h3>${esc(L(T('評估與估價')))}</h3><p>${esc(L(T('門市確認可行性、來源合法性與預估工期，再回覆費用。')))}</p></li><li><h3>${esc(L(T('確認內容與條件')))}</h3><p>${esc(L(T('雙方確認製作內容、交付項目與相關條件後才開始製作。')))}</p></li><li><h3>${esc(L(T('製作與交付')))}</h3><p>${esc(L(T('依約定製作，並說明後續維護方式與注意事項。')))}</p></li></ol>
<div class="note" style="margin-top:2.5rem"><strong class="t">${esc(L(T('關於標本的來源')))}</strong><p>${esc(L(T('標本委託會保留來源合法性、所有權與交付內容的紀錄。涉及活體、保育類物種或來源不明的項目，會先依營業登記與主管機關規範逐項確認，不接受來源不明的委託。')))}</p></div></div></section>
<section class="section rule-top"><div class="wrap two-col"><div><h2>${esc(L(T('參觀守則：讓動物安心，也讓你看得更久。')))}</h2><p class="lede" style="margin-top:1rem">${esc(L(T('是否有常駐展示動物、是否開放互動，以現場公告與工作人員指引為準。')))}</p></div>
<div><ul class="checklist"><li>${esc(L(T('來訪前請先聯絡，確認開放時段。')))}</li><li>${esc(L(T('請不要敲玻璃、隨意觸摸或餵食，讓動物自己決定休息或活動。')))}</li><li>${esc(L(T('拍照請關閉閃光燈，並避免突然的大聲響。')))}</li><li>${esc(L(T('兒童請由大人陪同，並保持安靜、放慢腳步。')))}</li></ul>
<div class="note" style="margin-top:2rem"><strong class="t">${esc(L(T('二樓不提供獸醫醫療服務')))}</strong><p>${esc(L(T('二樓不提供動物疾病診斷、處方與獸醫醫療服務。動物若有身體不適，請洽合格的獸醫院。')))}</p></div></div></div></section>
<section class="section rule-top"><div class="wrap"><div class="section-head"><h2>${esc(L(T('二樓的商品類別', 'Upstairs catalog', '2階の商品カテゴリー')))}</h2><p>${esc(L(T('以下為類別導覽，不代表庫存或價格。實際品牌、品項與供應情況，請洽門市。')))}</p></div><div class="products" data-products-floor="2F"><p class="empty">${esc(L(CLIENT.loading))}</p></div></div></section>
<section class="section rule-top"><div class="wrap visit"><div><h2>${esc(L(T('想看看二樓？')))}</h2><p class="lede">${esc(L(T('先聯絡我們確認開放時段，再安排這次參觀。')))}</p><div class="hero-links" style="margin-top:1.5rem"><a class="btn btn-solid" href="${landHref}">${ICON.phone}${esc(L(U.call))}</a><a class="btn btn-line" href="${pathOf('contact', lang)}">${esc(L(U.contact))}</a></div></div><div class="art" aria-hidden="true" style="color:var(--sage)">${coral({ id: 'nt-cr-' + lang })}</div></div></section>
</div>` });
}

/* ---------- 寄宿 ---------- */
function boarding(lang) {
  const L = (v) => pick(v, lang);
  const f = (id, label, req, type = 'text', extra = '') => `<div class="field"><label for="${id}">${esc(L(label))}${req ? `<span class="req">${esc(L(T('必填')))}</span>` : ''}</label>${type === 'textarea' ? `<textarea id="${id}" name="${id}" rows="3" ${extra}></textarea>` : `<input id="${id}" name="${id}" type="${type}" ${req ? 'required' : ''} ${extra}>`}</div>`;
  return layout({ lang, page: 'boarding', night: false, title: L(U.boarding), desc: L(T('寄宿以「先洽詢、經門市評估、再確認」為原則。不同物種、個體狀態與照護需求差異很大，需要先了解你的夥伴，才能判斷是否能提供合適的環境。')), body: `
<header class="page-head zone-night"><div class="wrap grid"><div><span class="floor-tag" aria-hidden="true">2F</span><h1>${esc(L(T('出門前，先為你的特殊寵物安排一份安心的照護計畫。')))}</h1>
<p class="lede" style="margin-top:1.25rem">${esc(L(T('寄宿以「先洽詢、經門市評估、再確認」為原則。不同物種、個體狀態與照護需求差異很大，需要先了解你的夥伴，才能判斷是否能提供合適的環境。')))}</p>
<p>${esc(L(T('特寵寄宿目前狀態', 'Boarding status', 'お預かりの状況')))}：${status('特寵寄宿', lang)}</p></div>
<div class="art" aria-hidden="true">${gecko({ id: 'bd-gk-' + lang })}</div></div></header>
<section class="section"><div class="wrap"><div class="note" style="margin-bottom:2.5rem"><strong class="t">${esc(L(T('洽詢不等於預約成立')))}</strong><p>${esc(L(T('送出洽詢訊息只是讓門市了解需求；須待門市評估並回覆確認後，才算預約。寄宿服務是否已開放，請見上方狀態標示。')))}</p></div>
<h2>${esc(L(T('寄宿洽詢的流程')))}</h2>
<ol class="steps" style="margin-top:2rem"><li><h3>${esc(L(T('提供資訊')))}</h3><p>${esc(L(T('填寫下方表單整理成訊息，或直接電話、私訊告知。')))}</p></li><li><h3>${esc(L(T('門市評估')))}</h3><p>${esc(L(T('依物種、日期、個體狀態與照護需求，評估當時是否能接待。')))}</p></li><li><h3>${esc(L(T('回覆與確認')))}</h3><p>${esc(L(T('回覆是否可接待、費用與條件，雙方確認後才成立預約。')))}</p></li><li><h3>${esc(L(T('入住前準備')))}</h3><p>${esc(L(T('確認飲食、設備與注意事項，以及入住與接回時間。')))}</p></li><li><h3>${esc(L(T('入住與接回')))}</h3><p>${esc(L(T('依約定時間入住與接回；過程中如有狀況會主動聯絡。')))}</p></li></ol></div></section>
<section class="section zone-paper"><div class="wrap two-col"><div><h2>${esc(L(T('洽詢時，請準備這些資訊')))}</h2>
<ul class="checklist" style="margin-top:1.5rem"><li>${esc(L(T('物種與數量：例如種類、隻數')))}</li><li>${esc(L(T('體型或年齡階段：幼體、亞成體或成體')))}</li><li>${esc(L(T('希望入住與接回日期與時間偏好')))}</li><li>${esc(L(T('飼養設備與餵食需求：食物種類、頻率')))}</li><li>${esc(L(T('溫濕度與照護注意事項：行為習慣、特殊狀況')))}</li></ul></div>
<div><h2>${esc(L(T('以下情形可能無法接待')))}</h2><ul class="checklist" style="margin-top:1.5rem"><li>${esc(L(T('物種或來源涉及法令限制（例如保育類）')))}</li><li>${esc(L(T('個體疑似生病或有傳染風險')))}</li><li>${esc(L(T('資訊不足，無法安排合適的環境')))}</li><li>${esc(L(T('超出當時可照護的容量或能力')))}</li></ul>
<p class="small" style="margin-top:1rem">${esc(L(T('實際接待標準於服務規章確認後公告。費用依物種、日數與照護條件，經門市確認後回覆。')))}</p></div></div></section>
<section class="section" id="composer-section"><div class="wrap two-col"><div><h2>${esc(L(T('整理成一則洽詢訊息')))}</h2><p style="margin-top:1rem">${esc(L(T('填寫後會在你的瀏覽器裡整理出一段文字，你可以複製後用電話、Instagram 或 LINE 傳給我們。資料不會上傳或儲存在本網站，是否送出由你決定。詳見隱私權說明。')))}</p>
<div class="note" data-svc-paused="特寵寄宿" hidden><strong class="t">${esc(L(T('寄宿目前暫停受理')))}</strong><p>${esc(L(T('表單暫時停用，歡迎來電了解恢復時間。')))}</p></div></div>
<div><form class="form" data-composer novalidate>
${f('cp-name', T('稱呼（選填）'))}${f('cp-species', T('物種'), true)}${f('cp-count', T('數量'))}${f('cp-size', T('體型／年齡階段'))}
<div class="field"><label for="cp-in">${esc(L(T('希望入住日')))}</label><input id="cp-in" name="cp-in" type="date"></div><div class="field"><label for="cp-out">${esc(L(T('希望接回日')))}</label><input id="cp-out" name="cp-out" type="date"></div>
${f('cp-feed', T('飼養設備與餵食'), false, 'textarea')}${f('cp-care', T('溫濕度／照護注意'), false, 'textarea')}${f('cp-note', T('其他備註（選填）'), false, 'textarea')}${f('cp-contact', T('方便聯絡的方式（選填）'))}
<div class="form-msg" data-kind="error" data-composer-error hidden role="alert"></div>
<div class="hero-links"><button class="btn btn-solid" type="submit">${esc(L(T('產生洽詢訊息')))}</button><button class="btn btn-line" type="reset">${esc(L(T('清除重填')))}</button></div>
<div data-composer-result hidden><div class="field"><label for="cp-out-text">${esc(L(T('洽詢訊息（可自行修改）')))}</label><textarea id="cp-out-text" rows="10"></textarea></div>
<div class="hero-links"><button class="btn btn-solid" type="button" data-use-composer>${esc(L(T('用這段訊息送給門市', 'Send this message to the shop', 'このメッセージを店に送る')))}</button><button class="btn btn-line" type="button" data-copy-from="cp-out-text">${esc(L(T('複製訊息')))}</button><a class="btn btn-line" data-line hidden href="#" rel="noopener">${esc(L(U.line))}</a><a class="btn btn-line" href="${landHref}">${esc(L(U.call))}</a></div>
<p class="small">${esc(L(T('複製後請貼到你選擇的管道送出。此訊息尚非預約成立，須待門市評估並回覆確認。')))}</p></div>
</form></div></div></section>
<section class="section zone-paper"><div class="wrap two-col"><div><h2>${esc(L(T('或直接在這裡送給門市')))}</h2></div><div>${inquiryForm(lang, '寄宿')}
<div class="note" style="margin-top:2rem"><strong class="t">${esc(L(T('寄宿不含獸醫醫療')))}</strong><p>${esc(L(T('吉佳不提供動物疾病診斷、處方與獸醫醫療服務。入住前請確認個體狀況良好；如有健康疑慮，請先洽合格獸醫院。')))}</p></div></div></div></section>
${cta(lang)}` });
}

/* 洽詢表單 */
function inquiryForm(lang, fixedType, idp = 'iq') {
  const L = (v) => pick(v, lang);
  const types = ['商品', '造景與標本', '參觀', '其他', '寄宿'];
  const typeField = fixedType ? `<input type="hidden" name="type" value="${fixedType}">` : `<div class="field"><label for="${idp}-type">${esc(L(T('洽詢類型')))}</label><select id="${idp}-type" name="type">${types.map((t) => `<option value="${t}">${esc(L(T(t, t === '寄宿' ? 'Pet boarding' : t, t === '寄宿' ? 'ペットのお預かり' : t)))}</option>`).join('')}</select></div>`;
  return `<form class="form" data-inquiry-form novalidate>
${typeField}
<div class="field"><label for="${idp}-name">${esc(L(T('稱呼（選填）')))}</label><input id="${idp}-name" name="name" maxlength="40" autocomplete="name"></div>
<div class="field"><label for="${idp}-contact">${esc(L(T('聯絡方式')))}<span class="req">${esc(L(T('必填')))}</span></label><input id="${idp}-contact" name="contact" maxlength="80" required autocomplete="tel" aria-describedby="${idp}-contact-h"><span class="hint" id="${idp}-contact-h">${esc(L(T('電話、Email 或 LINE ID 都可以', 'Phone, email or LINE ID', '電話・メール・LINE IDのいずれか')))}</span></div>
<div class="field"><label for="${idp}-msg">${esc(L(T('洽詢內容')))}<span class="req">${esc(L(T('必填')))}</span></label><textarea id="${idp}-msg" name="message" maxlength="2000" required></textarea></div>
<div class="hp" aria-hidden="true"><label for="${idp}-web">${esc(L(T('請勿填寫此欄')))}</label><input id="${idp}-web" name="website" tabindex="-1" autocomplete="off"></div>
<label class="check"><input type="checkbox" name="consent" required><span>${esc(L(T('我同意吉佳為了回覆這次洽詢，使用我填寫的資料。資料只用於聯絡與安排服務，處理完成後會刪除，詳見隱私權說明。')))} <a href="${pathOf('privacy', lang)}">${esc(L(U.privacy))}</a></span></label>
<div class="form-msg" data-form-msg hidden role="status" tabindex="-1"></div>
<div><button class="btn btn-solid" type="submit">${esc(L(T('送出洽詢')))}</button></div>
</form>`;
}

/* ---------- 圖鑑 ---------- */
function zukan(lang) {
  const L = (v) => pick(v, lang);
  return layout({ lang, page: 'zukan', night: true, title: L(U.zukan), desc: L(T('吉佳二樓的生態圖鑑：常見爬蟲、兩棲、節肢動物與海洋生物的基本資料，每一筆都附上可查證的來源。', 'Jijia’s field guide: basic facts on reptiles, amphibians, arthropods and marine life, each with sources you can check.', '吉佳の生き物図鑑：爬虫類・両生類・節足動物・海の生き物の基本情報を、確認できる出典とともに紹介します。')), body: `
<div class="zone-night">
<header class="page-head zone-night" data-zukan-head><div class="wrap grid"><div><h1>${esc(L(U.zukan))}</h1><p class="lede" style="margin-top:1.25rem">${esc(L(T('二樓常見的生物，一張一張認識。每一筆資料都附上可查證的來源。', 'Meet the animals you may find upstairs, one plate at a time. Every entry lists sources you can check.', '2階で出会える生き物を、一枚ずつ紹介します。どの項目にも確認できる出典を付けています。')))}</p>
<p class="small">${esc(L(T('圖鑑是一般知識介紹，不代表店內一定有這些生物，也不是飼養或醫療建議。', 'The guide is general information. It does not mean these animals are in the shop, and it is not care or veterinary advice.', '図鑑は一般的な情報です。店内にこれらの生き物がいることを示すものではなく、飼育や獣医療の助言でもありません。')))}</p></div>
<div class="art" aria-hidden="true">${specimen({ id: 'zk-sh-' + lang })}</div></div></header>
<section class="section" data-zukan-list-wrap aria-labelledby="zl-h"><div class="wrap"><h2 id="zl-h" class="vh">${esc(L(T('物種列表', 'Species', '種の一覧')))}</h2><div class="filters" data-zukan-filters></div><div class="plates" data-zukan-list><p class="empty">${esc(L(CLIENT.loading))}</p></div></div></section>
<section class="section" data-zukan-detail hidden><div class="wrap"></div></section>
</div>` });
}

/* ---------- 成員 ---------- */
function members(lang, seed) {
  const L = (v) => pick(v, lang);
  return layout({ lang, page: 'members', title: L(U.members), desc: L(T('董事長吉多、經理喜多、店長嚕嚕，還有副店長歐嚕嚕。','Meet Jiduo, Xiduo, Lulu and our assistant store manager, Oululu.','会長のジードゥオ、マネージャーのシードゥオ、店長のルル、そして副店長のオウルルです。')), body: `
<header class="page-head"><div class="wrap grid"><div><h1>${esc(L(T('吉佳的貓咪團隊')))}</h1><p class="lede" style="margin-top:1.25rem">${esc(L(T('董事長吉多、經理喜多、店長嚕嚕，還有副店長歐嚕嚕。','Meet Jiduo, Xiduo, Lulu and our assistant store manager, Oululu.','会長のジードゥオ、マネージャーのシードゥオ、店長のルル、そして副店長のオウルルです。')))}</p></div></div></header>
<section class="section"><div class="wrap"><div class="members" data-members="full">${membersStatic(seed.members, lang, true)}</div>
<p class="small" style="margin-top:2rem">${esc(L(T('以上為貓咪的趣味職稱。是否在店、活動範圍及是否開放互動，以現場公告與工作人員指引為準；請尊重牠們的休息，不要自行餵食。')))}</p></div></section>
<section class="section zone-paper"><div class="wrap two-col"><div><h2>${esc(L(T('嗨，我是嚕嚕。吉佳的貓咪店長。')))}</h2></div><div><p class="lede">${esc(L(T('把日子過得慢一點，把好奇心留多一點。嚕嚕象徵吉佳親切的一面；是否在店、活動範圍與是否開放互動，以現場公告與工作人員指引為準。')))}</p>
<p>${esc(L(T('若現場有動物展示或互動，請遵守工作人員指引，尊重動物的休息與個體需求，也請不要餵食。')))}</p>
<button class="btn btn-line" type="button" aria-expanded="false" aria-controls="lulu-msg" data-toggle="lulu-msg">${esc(L(T('向嚕嚕打招呼', 'Say hello to Lulu', 'ルルにあいさつする')))}</button>
<p id="lulu-msg" hidden style="margin-top:1rem">${esc(L(T('喵～歡迎來吉佳！互動前請先詢問工作人員，讓嚕嚕自己決定要不要靠近你。')))}</p>
<p style="margin-top:1.5rem"><a class="link-arrow" data-href="Instagram連結" href="${D['Instagram連結']}" rel="noopener">${esc(L(T('到 Instagram 看吉佳日常', 'See daily life at Jijia on Instagram', 'Instagramで吉佳の日常を見る')))}</a></p></div></div></section>` });
}

/* ---------- 商品 ---------- */
function products(lang) {
  const L = (v) => pick(v, lang);
  return layout({ lang, page: 'products', title: L(U.products), desc: L(T('先認識商品類別與服務，再和我們聊聊。目前為目錄展示，不提供線上購物；實際品牌、品項、價格與供應情況，請洽門市。')), body: `
<header class="page-head"><div class="wrap grid"><div><h1>${esc(L(T('從你的需要，找到合適的選擇。')))}</h1><p class="lede" style="margin-top:1.25rem">${esc(L(T('先認識商品類別與服務，再和我們聊聊。目前為目錄展示，不提供線上購物；實際品牌、品項、價格與供應情況，請洽門市。')))}</p>
<p class="small">${esc(L(T('可以把想問的品項加入「詢問清單」，再一次透過 LINE、電話或網站表單問我們。藥品與受限制品項不提供清單詢問，請來電或到店。', 'Add items you want to ask about to your inquiry list, then send it to us by LINE, phone or the website form. Medicines and restricted items cannot be added; please call or visit.', '気になる品目を「問い合わせリスト」に追加し、LINE・電話・サイトのフォームでまとめてお問い合わせいただけます。医薬品や取り扱いに制限のある品目は追加できません。お電話か店頭でどうぞ。')))}</p></div>
<div class="art" aria-hidden="true">${beetle({ id: 'pd-bt-' + lang })}</div></div></header>
<section class="section" aria-labelledby="pl-h"><div class="wrap"><h2 id="pl-h" class="vh">${esc(L(T('商品與服務列表', 'Items and services', '商品とサービスの一覧')))}</h2><div class="filters" role="group" aria-label="${esc(L(T('篩選', 'Filter', '絞り込み')))}" data-product-filters></div>
<div class="products" data-products-all><p class="empty">${esc(L(CLIENT.loading))}</p></div></div></section>
<button class="btn btn-solid list-fab" type="button" data-open-list hidden>${ICON.list}<span>${esc(L(CLIENT.list))}</span><span class="count" data-list-count>0</span></button>
<dialog class="drawer" data-list-drawer aria-labelledby="list-h"><div class="head"><h2 id="list-h" style="font-size:1.4rem">${esc(L(CLIENT.list))}</h2><button class="btn btn-quiet" type="button" data-close-list>${esc(L(CLIENT.close))}</button></div>
<div class="body"><ul data-list-items></ul><p class="empty" data-list-empty>${esc(L(CLIENT.listEmpty))}</p>
<div data-list-actions hidden><div class="field"><label for="list-msg">${esc(L(T('要傳給門市的訊息（可修改）', 'Message to send (you can edit it)', '送るメッセージ（編集できます）')))}</label><textarea id="list-msg" rows="7"></textarea></div>
<div class="how" data-line-how hidden><strong>${esc(L(T('還沒有送出', 'Not sent yet', 'まだ送信されていません')))}</strong>${esc(L(CLIENT.lineNote))}</div><div class="how" data-noline-how>${esc(L(CLIENT.noLine))}</div>
<div class="hero-links" style="margin-bottom:1.5rem"><a class="btn btn-solid" data-line-send hidden href="#" rel="noopener">${esc(L(CLIENT.openLine))}</a><button class="btn btn-line" type="button" data-copy-from="list-msg">${esc(L(CLIENT.copyMsg))}</button><a class="btn btn-line" href="${landHref}">${esc(L(U.call))}</a></div>
<details><summary class="btn btn-quiet">${esc(L(CLIENT.sendWeb))}</summary>${inquiryForm(lang, '商品', 'lq').replace('data-inquiry-form', 'data-inquiry-form data-with-list')}</details>
<p style="margin-top:1.5rem"><button class="btn btn-quiet" type="button" data-clear-list>${esc(L(CLIENT.clear))}</button></p></div></div></dialog>` });
}

/* ---------- 消息 ---------- */
function news(lang) {
  const L = (v) => pick(v, lang);
  return layout({ lang, page: 'news', title: L(U.news), desc: L(T('吉佳藥局的營業、服務開放與活動消息。', 'Updates on opening, services and events at Jijia Pharmacy.', '吉佳薬局の営業・サービス開始・イベントのお知らせ。')), body: `
<header class="page-head"><div class="wrap"><h1>${esc(L(U.news))}</h1></div></header>
<section class="section"><div class="wrap two-col"><div></div><div><ul class="news-list" data-news-all><li><span></span><span class="empty">${esc(L(CLIENT.loading))}</span></li></ul><article data-news-detail hidden></article></div></div></section>` });
}

/* ---------- 關於 ---------- */
function about(lang) {
  const L = (v) => pick(v, lang);
  const legend = [['已啟用', '已實際提供，並具備所需許可與接單能力。'], ['洽詢中', '需依個案確認，並非保證接單。'], ['規劃中', '正在籌備，尚未開放。'], ['暫停', '曾開放但目前暫不接受服務。']];
  return layout({ lang, page: 'about', title: L(U.about), desc: L(T('認識吉佳藥局的品牌理念、「吉」字與貓掌的標誌故事、貓咪店長嚕嚕，以及一、二樓各自的服務提供者資訊。')), body: `
<header class="page-head"><div class="wrap grid"><div><h1>${esc(L(T('專業是一份責任，好奇是探索的開始。')))}</h1><p class="lede" style="margin-top:1.25rem">${esc(L(T('吉佳希望成為熟悉的街角藥局，同時讓生命科學與自然美學以不打擾日常的方式進入生活。')))}</p></div>
<div class="art"><img src="/assets/brand-mark-480.webp" width="480" height="496" alt="${esc(L(T('吉佳藥局店徽｜吉字與貓掌。')))}" style="max-width:12rem;border-radius:6px"></div></div></header>
<section class="section"><div class="wrap two-col"><div><h2>${esc(L(T('一個「吉」字，一份溫暖的迎接。')))}</h2></div><div class="prose"><p class="lede">${esc(L(T('以「吉」字變形結合貓掌，延伸原木的溫度。這是吉佳對日常照護與生命之美的想像：專業、親切、溫暖、簡潔，並讓自然生態成為值得細細品味的另一層風景。')))}</p>
<p>${esc(L(T('我們以原木色、深墨綠與米白作為主色：藥局區乾淨明亮，自然空間則多一點植栽的質感。')))}</p>
<p><a class="link-arrow" href="${pathOf('members', lang)}">${esc(L(T('認識吉多、喜多、嚕嚕與歐嚕嚕', 'Meet Jiduo, Xiduo, Lulu and Oululu', 'ジードゥオ・シードゥオ・ルル・オウルルの紹介')))}</a></p></div></div></section>
<section class="section zone-paper"><div class="wrap two-col"><div><h2>${esc(L(T('服務提供者資訊')))}</h2><p style="margin-top:1rem">${esc(L(T('一樓藥局與二樓空間由各自合法經營主體負責，空間、金流與人員各自分開。')))}</p></div>
<div><dl class="info-list"><dt>${esc(L(T('一樓｜社區藥局')))}</dt><dd data-s="一樓經營主體" data-empty="${esc(L(T('登記確認後公告')))}">${esc(L(T('登記確認後公告')))}</dd><dt>${esc(L(T('二樓｜自然與特寵空間')))}</dt><dd data-s="二樓經營主體" data-empty="${esc(L(T('登記確認後公告')))}">${esc(L(T('登記確認後公告')))}</dd></dl>
<h3 style="margin-top:2.5rem;font-size:1.15rem">${esc(L(T('服務狀態標示說明')))}</h3>
<dl class="info-list" style="margin-top:.75rem">${legend.map(([k, v]) => `<dt><span class="status" data-s="${k}">${esc(L(CLIENT.statuses[k]))}</span></dt><dd>${esc(L(T(v)))}</dd>`).join('')}</dl>
<p class="small" style="margin-top:1rem">${esc(L(T('插畫為原創線稿，不是實景照片或實際庫存。', 'Illustrations are original line drawings, not photos of the shop or its stock.', 'イラストはオリジナルの線画で、店舗や在庫の写真ではありません。')))}</p></div></div></section>
${cta(lang)}` });
}

/* ---------- 聯絡 ---------- */
function contact(lang) {
  const L = (v) => pick(v, lang);
  return layout({ lang, page: 'contact', title: L(U.contact), desc: L(T('領藥、選物、寄宿或參觀，先打個電話或傳個訊息，我們協助確認當日服務與開放時段。')), body: `
<header class="page-head"><div class="wrap grid"><div><h1>${esc(L(T('歡迎先聯絡我們，再安排這次來訪。')))}</h1><p class="lede" style="margin-top:1.25rem">${esc(L(T('領藥、選物、寄宿或參觀，先打個電話或傳個訊息，我們協助確認當日服務與開放時段。')))}</p></div><div class="art" aria-hidden="true">${herb({ id: 'ct-hb-' + lang })}</div></div></header>
<div class="wrap" style="margin-top:2.5rem">${plaque(lang)}</div>
<section class="section"><div class="wrap two-col"><div><h2>${esc(L(T('來找我們')))}</h2>
${lang !== 'zh' ? `<div class="note" style="margin-top:1.5rem"><strong class="t">${esc(L(U.addrForTaxi))}</strong><p lang="zh-Hant-TW" style="font:600 1.6rem/1.5 var(--font-zh-serif);margin:.5rem 0 0">吉佳藥局<br>臺北市士林區中山北路六段746號</p><p lang="en" style="margin:.5rem 0 0">No. 746, Sec. 6, Zhongshan N. Rd., Shilin Dist., Taipei City</p></div>` : ''}</div>
<div><dl class="info-list"><dt>${esc(L(U.address))}</dt><dd><span lang="zh-Hant-TW" data-s="地址">${esc(D['地址'])}</span><br><span class="small">${esc(L(T('1F 社區藥局　/　2F 自然與特寵空間', '1F community pharmacy / 2F nature and exotic-pet space', '1F 地域の薬局　/　2F 自然とエキゾチックペット')))}</span></dd>
<dt>${esc(L(U.hours))}</dt><dd data-s="營業時間">${esc(D['營業時間'])}</dd>
<dt>${esc(L(U.pharmacistHours))}</dt><dd data-s="藥師服務時段" data-empty="${esc(L(T('確認後公告')))}">${esc(L(T('確認後公告')))}</dd>
<dt>${esc(L(U.upstairsHours))}</dt><dd data-s="二樓開放時段" data-empty="${esc(L(T('確認後公告')))}">${esc(L(T('確認後公告')))}</dd>
<dt>${esc(L(U.phone))}</dt><dd>${phonePair(lang)}</dd>
<div data-if="交通方式" hidden><dt>${esc(L(T('交通方式', 'Getting here', 'アクセス')))}</dt><dd data-s="交通方式" style="white-space:pre-line"></dd></div>
<dt>${esc(L(U.follow))}</dt><dd><a data-href="Instagram連結" href="${D['Instagram連結']}" rel="noopener">Instagram ↗</a>　<a data-href="Threads連結" href="${D['Threads連結']}" rel="noopener">Threads ↗</a><span data-if="Facebook連結" hidden>　<a data-href="Facebook連結" href="#" rel="noopener">Facebook ↗</a></span></dd></dl>
<p style="margin-top:1.5rem"><a class="btn btn-line" href="${mapHref}" data-map rel="noopener">${ICON.pin}${esc(L(T('開啟 Google Maps 導航', 'Open in Google Maps', 'Googleマップで開く')))}</a></p></div></div></section>
<section class="section zone-paper" id="message"><div class="wrap two-col"><div><h2>${esc(L(T('線上留言洽詢')))}</h2><p style="margin-top:1rem">${esc(L(T('商品、造景標本或參觀的問題可以在這裡留言。請不要填寫病情、用藥或處方等健康資料；領藥與用藥問題請直接來電，由藥師說明。')))}</p></div><div>${inquiryForm(lang)}</div></div></section>` });
}

/* ---------- 隱私 ---------- */
function privacy(lang) {
  const L = (v) => pick(v, lang);
  const P = (zh, en, ja) => `<p>${esc(L(T(zh, en, ja)))}</p>`;
  return layout({ lang, page: 'privacy', title: L(U.privacy), desc: L(T('吉佳藥局網站蒐集哪些資料、如何使用與保存，以及使用的第三方服務。', 'What the Jijia Pharmacy website collects, how it is used and kept, and which third-party services it uses.', '吉佳薬局サイトが取得する情報、その利用と保管、利用している外部サービスについて。')), body: `
<header class="page-head"><div class="wrap"><h1>${esc(L(U.privacy))}</h1><p class="small" style="margin-top:1rem">${esc(L(T('最後更新：2026 年 12 月 15 日。此為草稿，正式上線前請由店方與專業人士確認。', 'Last updated 15 December 2026. Draft: to be confirmed by the shop and a professional before launch.', '最終更新：2026年12月15日。下書きのため、公開前に店舗と専門家が確認します。')))}</p></div></header>
<section class="section"><div class="wrap"><div class="prose">
<h2>${esc(L(T('1. 本網站蒐集什麼？')))}</h2>${P('瀏覽本網站不需要註冊或登入，網站沒有會員、購物車或付款功能。只有在你主動送出線上洽詢表單時，我們才會取得你填寫的資料：洽詢類型、稱呼（選填）、聯絡方式、洽詢內容與送出時間。')}
${P('「寄宿洽詢訊息產生器」與「詢問清單」只在你的瀏覽器內整理文字，不會上傳；按下「送出洽詢」才會傳給門市。', 'The boarding message builder and the inquiry list only arrange text inside your browser and upload nothing until you press “Send inquiry”.', '「お預かり相談メッセージ作成」と「問い合わせリスト」はブラウザ内で文章を整えるだけで、「問い合わせを送信」を押すまで送信されません。')}
${P('網站會在你的瀏覽器記住語言選擇與詢問清單，方便下次瀏覽時沿用。清除網站資料即可重設。', 'The site remembers your language choice and inquiry list in your browser for next time. Clearing site data resets them.', '言語の選択と問い合わせリストは、次回のためにブラウザに保存されます。サイトデータを消去するとリセットされます。')}
<h2>${esc(L(T('2. 資料怎麼使用、保存多久')))}</h2>${P('蒐集目的：回覆你的洽詢、評估與安排服務。不會用於行銷，也不會提供給無關的第三方。')}${P('保存期間：洽詢處理完成後 6 個月內刪除；若後續成立服務，依該服務的必要期間保存。')}${P('誰能看到：僅限吉佳授權的管理人員，需登入後台才能查看。')}${P('你的權利：你可以請求查詢、閱覽、補充、更正、停止使用或刪除你的資料，請以電話聯絡門市（0972-960-069）。')}${P('請不要填寫身分證字號、健保卡號、病情、用藥或處方等敏感資料；這類問題請來電或到店由藥師處理。')}
<h2>${esc(L(T('3. 第三方服務')))}</h2>${P('本網站使用或連結下列外部服務，它們可能依各自的政策蒐集連線資訊（例如 IP 位址、裝置與瀏覽資訊）：')}
<ul class="checklist"><li>${esc(L(T('Cloudflare：網站代管、資料介面與防濫用保護', 'Cloudflare: hosting, the data API and abuse protection', 'Cloudflare：サイトのホスティング、データAPI、不正利用対策')))}</li><li>${esc(L(T('Google Firebase：儲存商品、消息、營業狀態，以及你送出的洽詢內容', 'Google Firebase: stores products, news, opening status and the inquiries you send', 'Google Firebase：商品・お知らせ・営業状況と、送信されたお問い合わせを保存')))}</li><li>${esc(L(T('LINE：門市收到新洽詢時的內部通知（通知內容不含你的聯絡方式）')))}</li><li>${esc(L(T('Google 地圖、Instagram、Threads、LINE：外部連結，點擊後即進入各平台', 'Google Maps, Instagram, Threads, LINE: external links that take you to each platform', 'Googleマップ・Instagram・Threads・LINE：外部リンク（各サービスへ移動します）')))}</li></ul>
${P('網頁字體由本網站自行提供，不會連到 Google Fonts。', 'Web fonts are served by this site and do not load from Google Fonts.', 'Webフォントは本サイトから配信しており、Google Fontsには接続しません。')}
<h2>${esc(L(T('4. 網站內容的性質')))}</h2>${P('本網站內容為一般資訊，不構成醫療建議，也不是任何服務或商品供應的保證。保健食品不能取代均衡飲食、藥物或醫療。商品、價格與供應情況以門市確認為準；網站不提供線上購物，也不提供藥品線上購買、付款或寄送。', 'Information on this site is general, is not medical advice and does not guarantee any service or product. Supplements are no substitute for a balanced diet, medicine or medical care. Products, prices and availability are as confirmed in store; the site offers no online shopping and no online purchase, payment or delivery of medicines.', '本サイトの内容は一般的な情報であり、医療上の助言や、サービス・商品の提供を保証するものではありません。健康食品はバランスのよい食事・医薬品・医療の代わりにはなりません。商品・価格・在庫は店頭でご確認ください。オンライン販売、医薬品のオンライン購入・決済・配送は行っていません。')}
<h2>${esc(L(T('5. 服務提供者')))}</h2>${P('一樓藥局與二樓服務由各自合法經營主體負責，詳見關於吉佳的服務提供者資訊。')}
</div></div></section>` });
}

function notFound(lang) {
  const L = (v) => pick(v, lang);
  return layout({ lang, page: '404', noindex: true, title: L(T('找不到這個頁面', 'Page not found', 'ページが見つかりません')), desc: '', body: `
<section class="section"><div class="wrap visit"><div><h1 style="font-size:var(--fs-h2)">${esc(L(T('找不到這個頁面', 'Page not found', 'ページが見つかりません')))}</h1><p class="lede" style="margin-top:1rem">${esc(L(T('網址可能已經改了。舊網站的頁面都會自動轉到新的位置；也可以從首頁重新開始。', 'The address may have changed. Old pages redirect automatically, or you can start again from the home page.', 'アドレスが変わった可能性があります。旧サイトのページは自動で移動します。トップページからもどうぞ。')))}</p>
<p><a class="btn btn-solid" href="${pathOf('home', lang)}">${esc(L(U.home))}</a></p></div><div class="art" aria-hidden="true">${gecko({ id: 'nf-gk' })}</div></div></section>` });
}

export const RENDER = { home, pharmacy, nature, boarding, zukan, members, products, news, about, contact, privacy, '404': notFound };
