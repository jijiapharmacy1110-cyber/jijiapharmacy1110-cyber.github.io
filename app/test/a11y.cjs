// 無障礙（axe-core，WCAG 2.2 AA 規則）與版面檢查：node test/a11y.cjs http://127.0.0.1:8788
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.argv[2] || 'http://127.0.0.1:8788';
const pages = ['/', '/pharmacy/', '/nature/', '/boarding/', '/zukan/', '/members/', '/products/', '/news/', '/about/', '/contact/', '/privacy/', '/en/', '/en/nature/', '/en/contact/', '/ja/', '/ja/products/', '/ja/members/', '/admin/'];
const widths = [320, 375, 390, 430, 768, 1024, 1366, 1440, 1920];
(async () => {
  const b = await chromium.launch();
  const report = { axe: {}, overflow: [], smallTargets: {} };
  for (const u of pages) {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 }, bypassCSP: true });
    await p.goto(BASE + u, { waitUntil: 'networkidle' });
    await p.addScriptTag({ content: axeSrc });
    const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes[0]?.target?.join(' ') })));
    report.axe[u] = r;
    await p.close();
  }
  for (const w of widths) for (const u of ['/', '/nature/', '/products/', '/members/', '/contact/', '/en/', '/ja/', '/admin/']) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto(BASE + u, { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => {
      const ov = document.documentElement.scrollWidth - innerWidth;
      const small = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, summary')].filter((el) => {
        const rc = el.getBoundingClientRect(); if (!rc.width || !rc.height) return false;
        if (el.closest('p, li, dd') && el.tagName === 'A' && !el.className) return false; // 行內文字連結（WCAG 2.5.8 例外）
        return rc.height < 24 || rc.width < 24;
      }).map((el) => el.tagName + '.' + el.className + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20) + '"');
      return { ov, small: small.slice(0, 5) };
    });
    if (r.ov > 0) report.overflow.push(`${u}@${w}: ${r.ov}px`);
    if (r.small.length) report.smallTargets[`${u}@${w}`] = r.small;
    await p.close();
  }
  await b.close();
  fs.writeFileSync(path.join(__dirname, '..', '..', 'docs', 'test-a11y.json'), JSON.stringify(report, null, 1));
  const total = Object.values(report.axe).reduce((a, v) => a + v.length, 0);
  for (const [u, v] of Object.entries(report.axe)) if (v.length) console.log(u, v.map((x) => `${x.id}(${x.impact})x${x.n} ${x.sample}`).join(' | '));
  console.log('axe violations:', total, '| overflow:', report.overflow.length ? report.overflow.join(', ') : 'none', '| small targets:', Object.keys(report.smallTargets).length);
  for (const [k, v] of Object.entries(report.smallTargets).slice(0, 6)) console.log('  small', k, v.join(' ; '));
})();
