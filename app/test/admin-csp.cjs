// 後台 CSP 煙霧測試（不繞過 CSP）：確認 Firebase 登入腳本沒有被安全標頭擋下
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const refused = [];
  p.on('console', (m) => { if (/Content Security Policy|Refused to/.test(m.text())) refused.push(m.text()); });
  const res = await p.goto((process.argv[2] || 'http://127.0.0.1:8788') + '/admin/', { waitUntil: 'load' });
  const csp = (await res.allHeaders())['content-security-policy'] || '';
  await p.waitForTimeout(2500);
  await b.close();
  const gstaticBlocked = refused.some((t) => /gstatic/.test(t));
  console.log('CSP header:', csp.includes('gstatic') ? 'admin policy (含 gstatic)' : csp.slice(0, 80));
  console.log('CSP 擋下的資源:', refused.length ? refused.map((t) => t.slice(0, 140)).join('\n') : '無');
  process.exit(gstaticBlocked || !csp.includes('gstatic') ? 1 : 0);
})();
