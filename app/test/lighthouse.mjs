// Lighthouse（實驗室數據，本機 wrangler pages dev；非真實使用者數據）：node test/lighthouse.mjs http://127.0.0.1:8788
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
const chromePath = process.env.CHROME_PATH;
import { writeFileSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:8788';
const pages = (process.env.PAGES || '/,/nature/,/products/,/en/').split(',');
const chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ['--headless=new', '--no-sandbox'] });
const out = {};
for (const formFactor of ['mobile', 'desktop']) for (const u of pages) {
  const cfg = formFactor === 'desktop' ? (await import('lighthouse/core/config/desktop-config.js')).default : undefined;
  const r = await lighthouse(BASE + u, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }, cfg);
  const c = r.lhr.categories, a = r.lhr.audits;
  out[`${formFactor} ${u}`] = { perf: Math.round(c.performance.score * 100), a11y: Math.round(c.accessibility.score * 100), bp: Math.round(c['best-practices'].score * 100), seo: Math.round(c.seo.score * 100),
    LCP: a['largest-contentful-paint'].displayValue, CLS: a['cumulative-layout-shift'].displayValue, TBT: a['total-blocking-time'].displayValue, FCP: a['first-contentful-paint'].displayValue,
    fails: Object.values(a).filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode === 'binary').map((x) => x.id) };
  console.log(formFactor, u, JSON.stringify(out[`${formFactor} ${u}`]));
}
await chrome.kill();
writeFileSync(new URL('../../docs/test-lighthouse.json', import.meta.url), JSON.stringify({ note: '本機 wrangler pages dev 的實驗室數據（模擬節流），不是真實使用者數據（CrUX）。正式網域上線後需以 PageSpeed Insights 重新量測。', at: new Date().toISOString(), results: out }, null, 1));
