// 建置：node tools/build.mjs [--demo]
// 正式版輸出到 app/site（Cloudflare Pages 的輸出資料夾）
// 展示版（--demo）輸出到 app/dist-demo：資料存在瀏覽器、使用標示過的開發測試資料，不連任何後端。
import { rmSync, mkdirSync, writeFileSync, readFileSync, cpSync, readdirSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { RENDER, PAGES, pathOf, LEGACY, ORIGIN } from './pages.mjs';
import { LANGS, newTranslations, missingTranslations, HTML_LANG } from './i18n.mjs';
import { buildingSection } from './illustrations.mjs';

const DEMO = process.argv.includes('--demo');
const APP = new URL('../', import.meta.url).pathname;
const ROOT = join(APP, '..');
const OUT = join(APP, DEMO ? 'dist-demo' : 'site');
const NM = join(APP, 'node_modules');
const seed = JSON.parse(readFileSync(join(APP, 'src', DEMO ? 'seed-demo.json' : 'seed-data.json'), 'utf8'));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const write = (rel, data) => { const p = join(OUT, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, data); };

/* 1) 靜態資源 */
cpSync(join(APP, 'web'), OUT, { recursive: true });
if (DEMO) {
  cpSync(join(APP, 'src'), join(OUT, 'js', 'src'), { recursive: true, filter: (p) => !p.endsWith('seed-data.json') && !p.endsWith('firestore.js') && !p.endsWith('server.js') });
}

mkdirSync(join(OUT, 'admin', 'lib'), { recursive: true });
for (const f of ['schema.js', 'policy.js']) cpSync(join(APP, 'src', f), join(OUT, 'admin', 'lib', f));

/* 2) 圖片：保留原檔，另外產生 webp 尺寸 */
const A = join(ROOT, 'legacy-live', 'assets');
mkdirSync(join(OUT, 'assets'), { recursive: true });
for (const f of readdirSync(A).filter((f) => /\.(jpe?g|png)$/.test(f))) {
  cpSync(join(A, f), join(OUT, 'assets', f));
  if (f.endsWith('.jpg')) for (const w of [480, 800, 1200]) await sharp(join(A, f)).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 74 }).toFile(join(OUT, 'assets', f.replace('.jpg', `-${w}.webp`)));
}
if (existsSync(join(A, 'products'))) cpSync(join(A, 'products'), join(OUT, 'assets', 'products'), { recursive: true });
const mark = join(A, 'brand-mark.png');
await sharp(mark).resize({ width: 72 }).webp({ quality: 86 }).toFile(join(OUT, 'assets', 'brand-mark-72.webp'));
await sharp(mark).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 86 }).toFile(join(OUT, 'assets', 'brand-mark-480.webp'));
await sharp(mark).resize(64, 64, { fit: 'contain', background: '#F7F4ED' }).png().toFile(join(OUT, 'assets', 'favicon-64.png'));
await sharp(mark).resize(180, 180, { fit: 'contain', background: '#F7F4ED' }).png().toFile(join(OUT, 'assets', 'apple-touch-icon.png'));
// 社群分享圖：象牙底＋原創剖面線稿＋店徽（不含文字，避免字型依賴）
const sec = buildingSection({ id: 'og', title: '' }).replace('<svg class="section-drawing"', '<svg class="section-drawing" width="520" height="618" color="#76563E" style="color:#76563E"').replace(/currentColor/g, '#76563E');
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#F7F4ED"/><rect x="0" y="560" width="1200" height="70" fill="#76563E"/><g transform="translate(640 6)">${sec.replace(/^<svg[^>]*>/, '<svg viewBox="0 0 640 760" width="520" height="618">')}</g></svg>`;
const ogBase = await sharp(Buffer.from(ogSvg)).png().toBuffer();
const markBuf = await sharp(mark).resize({ height: 300 }).png().toBuffer();
await sharp(ogBase).composite([{ input: markBuf, left: 190, top: 130 }]).png().toFile(join(OUT, 'assets', 'og-image.png'));

/* 3) 字型：自行提供（不連 Google Fonts），只放用到的字重 */
const fontCss = [];
const addFont = (pkg, cssFile, name) => {
  const dir = join(NM, pkg);
  let css = readFileSync(join(dir, cssFile), 'utf8');
  css = css.replace(/url\(\.\/files\/([^)]+)\)/g, (_, f) => `url(/fonts/${name}/${f})`).replace(/,\s*url\([^)]+\.woff\) format\('woff'\)/g, '');
  const used = [...css.matchAll(/\/fonts\/[^/]+\/([^)]+\.woff2)/g)].map((m) => m[1]);
  mkdirSync(join(OUT, 'fonts', name), { recursive: true });
  for (const f of used) cpSync(join(dir, 'files', f), join(OUT, 'fonts', name, f));
  fontCss.push(`/* ${pkg} ${cssFile} — SIL Open Font License 1.1 */\n` + css);
};
addFont('@fontsource/libre-baskerville', '400.css', 'libre-baskerville');
addFont('@fontsource/libre-baskerville', '400-italic.css', 'libre-baskerville');
addFont('@fontsource-variable/source-sans-3', 'index.css', 'source-sans-3');
write('fonts/fonts.css', fontCss.join('\n'));

/* 4) 版本字串（快取用） */
const hash = createHash('sha256');
for (const f of ['css/site.css', 'js/site.js']) hash.update(readFileSync(join(OUT, f)));
const V = hash.digest('hex').slice(0, 10);

/* 5) 頁面 */
const urls = [];
for (const lang of LANGS) for (const page of PAGES) {
  let html = RENDER[page](lang, seed).replace(/__V__/g, V);
  if (DEMO) html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="jijia-demo" content="1">');
  write(join(pathOf(page, lang), 'index.html'), html);
  urls.push({ page, lang });
}
write('404.html', RENDER['404']('zh', seed).replace(/__V__/g, V));
for (const l of ['en', 'ja']) write(`${l}/404.html`, RENDER['404'](l, seed).replace(/__V__/g, V));

/* 5b) 標題字型子集（依頁面實際文字＋種子資料＋現行站譯文） */
const { execFileSync } = await import('node:child_process');
const extraTxt = join(OUT, '..', '.font-extra.txt');
const pickNames = (o) => [...(o.members || []).flatMap((m) => [m.name, m.role, m.translations?.ja?.name, m.translations?.ja?.role]), ...(o.products || []).map((p) => p.name), ...(o.species || []).flatMap((x) => [x.name, x.translations?.ja?.name]), ...(o.news || []).map((n) => n.title), '籌備中已開幕暫停營業営業中開店準備中一時休業'].filter(Boolean).join('');
writeFileSync(extraTxt, pickNames(seed));
try {
  if (!existsSync('/usr/share/fonts/opentype/noto/NotoSerifCJK-SemiBold.ttc')) throw new Error('找不到 Noto Serif CJK SemiBold');
  console.log(execFileSync('python3', [join(APP, 'tools', 'subset-fonts.py'), OUT, extraTxt]).toString().trim());
  for (const f of ['jijia-serif-tc.woff2', 'jijia-serif-jp.woff2']) cpSync(join(OUT, 'fonts', f), join(APP, 'tools', 'fonts', f));
} catch (e) {
  console.warn('標題字型子集未重新產生（' + e.message + '），沿用 tools/fonts/ 裡的版本');
  for (const f of ['jijia-serif-tc.woff2', 'jijia-serif-jp.woff2']) cpSync(join(APP, 'tools', 'fonts', f), join(OUT, 'fonts', f));
}
rmSync(extraTxt);
const fontV = (k) => createHash('sha256').update(readFileSync(join(OUT, 'fonts', `jijia-serif-${k}.woff2`))).digest('hex').slice(0, 8);
{ const fv = { TC: fontV('tc'), JP: fontV('jp') };
  const walkHtml = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walkHtml(p); else if (f.endsWith('.html')) writeFileSync(p, readFileSync(p, 'utf8').replace(/__FV_(TC|JP)__/g, (_, k) => fv[k])); } };
  walkHtml(OUT); }
write('fonts/fonts.css', `/* 吉佳標題字型子集：Noto Serif CJK SemiBold（SIL OFL 1.1），build 時依網站文字產生 */
@font-face{font-family:'Jijia Serif TC';font-style:normal;font-weight:600;font-display:optional;src:url(/fonts/jijia-serif-tc.woff2?v=${fontV('tc')}) format('woff2')}
@font-face{font-family:'Jijia Serif JP';font-style:normal;font-weight:600;font-display:optional;src:url(/fonts/jijia-serif-jp.woff2?v=${fontV('jp')}) format('woff2')}
` + readFileSync(join(OUT, 'fonts', 'fonts.css'), 'utf8'));

/* 6) 後台 */
let adminHtml = readFileSync(join(OUT, 'admin', 'index.html'), 'utf8').replace(/__V__/g, V);
if (DEMO) adminHtml = adminHtml.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="jijia-demo" content="1">');
write('admin/index.html', adminHtml);

/* 7) 轉址、標頭、robots、sitemap */
const redirects = [
  ...Object.entries(LEGACY).map(([f, p]) => `/${f} ${pathOf(p, 'zh')} 301`),
  '/admin.html /admin/ 301',
  '/en /en/ 301', '/ja /ja/ 301',
];
write('_redirects', redirects.join('\n') + '\n');
const csp = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'",
  "connect-src 'self'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'", 'upgrade-insecure-requests',
].join('; ');
// 後台需要連 Google 登入（Firebase Authentication）
const adminCsp = [
  "default-src 'self'", "script-src 'self' https://www.gstatic.com https://apis.google.com", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self'", "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com", "frame-src https://*.firebaseapp.com https://accounts.google.com https://apis.google.com",
  "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join('; ');
// 注意：Cloudflare 會把同一路徑符合的多條規則合併，所以 CSP 不放在 /*，而是分別列出前台與後台路徑，避免後台拿到兩套 CSP。
const publicPaths = ['/', '/404.html', ...PAGES.filter((p) => p !== 'home').map((p) => `/${p}/*`), '/en/*', '/ja/*'];
write('_headers', `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains

${publicPaths.map((p) => `${p}
  Content-Security-Policy: ${csp}
  Cross-Origin-Opener-Policy: same-origin`).join('\n\n')}

/admin/*
  Content-Security-Policy: ${adminCsp}
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=604800
/css/*
  Cache-Control: public, max-age=31536000, immutable
/js/*
  Cache-Control: public, max-age=31536000, immutable
`);
write('robots.txt', `User-agent: *\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${PAGES.map((p) => LANGS.map((l) => `<url><loc>${ORIGIN}${pathOf(p, l)}</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${HTML_LANG[x]}" href="${ORIGIN}${pathOf(p, x)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathOf(p, 'zh')}"/></url>`).join('\n')).join('\n')}\n</urlset>\n`);

/* 8) 新翻譯待審清單 */
if (!DEMO) {
  const rows = [...newTranslations.entries()].map(([zh, t]) => `| ${zh.replace(/\|/g, '｜')} | ${String(t.en || '').replace(/\|/g, '/')} | ${String(t.ja || '').replace(/\|/g, '/')} |`);
  writeFileSync(join(ROOT, 'docs', 'translations-to-review.md'), `# 新增翻譯待審清單\n\n下列文字是這次改版新寫的英文與日文（現行站沒有對應譯文）。上線前請店家或譯者確認；涉及健康、用藥與動物照護的句子尤其需要人工確認。\n現行站已公開的句子，改版直接沿用原譯文，不在此清單。\n\n共 ${rows.length} 句。\n\n| 中文 | English | 日本語 |\n|---|---|---|\n${rows.join('\n')}\n`);
}
let files = 0, bytes = 0;
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); const s = statSync(p); if (s.isDirectory()) walk(p); else { files++; bytes += s.size; } } };
walk(OUT);
if (missingTranslations.size) console.warn('缺少英日文翻譯：\n' + [...missingTranslations].join('\n'));
console.log(`${DEMO ? 'demo' : 'site'} built: ${files} files, ${(bytes / 1048576).toFixed(1)} MB, v=${V}, new translations=${newTranslations.size}`);
