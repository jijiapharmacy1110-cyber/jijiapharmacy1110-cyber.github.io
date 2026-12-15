// 端對端測試（展示版，資料只在瀏覽器）：node test/e2e-demo.cjs http://127.0.0.1:8803
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.argv[2] || 'http://127.0.0.1:8803';
const results = [];
const step = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message.split('\n')[0]]); } };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await step('首頁載入、顯示展示版標示、三位成員各自一組輪播', async () => {
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    assert.ok(await p.locator('.demo-bar').count());
    assert.equal(await p.locator('[data-members] .member').count(), 3);
    assert.equal(await p.locator('[data-members] [data-carousel]').count(), 3);
    // 吉多的輪播只含吉多的照片
    const alts = await p.locator('#jidu img').evaluateAll((ims) => ims.map((i) => i.alt));
    assert.ok(alts.every((a) => a.includes('吉多')), alts.join());
  });
  await step('圖鑑精選出現（展示資料已審核）', async () => {
    await p.waitForSelector('[data-zukan-teaser]:not([hidden]) .plate');
    assert.ok((await p.locator('[data-zukan-teaser] .plate').count()) >= 4);
  });
  await step('樓層切換：2F 面板、網址同步、方向鍵', async () => {
    await p.click('#tab-2f');
    await p.waitForFunction(() => document.querySelector('[data-floor-root]').dataset.floor === '2f');
    assert.equal(await p.getAttribute('[data-floor-root]', 'data-floor'), '2f');
    assert.match(p.url(), /floor=2f/);
    assert.equal(await p.isVisible('#panel-2f'), true);
    await p.focus('#tab-2f'); await p.keyboard.press('ArrowLeft');
    await p.waitForFunction(() => document.querySelector('[data-floor-root]').dataset.floor === '1f', null, { timeout: 3000 });
    assert.equal(await p.getAttribute('[data-floor-root]', 'data-floor'), '1f');
  });
  await step('?preview=1 不會顯示預覽內容', async () => {
    await p.goto(BASE + '/?preview=1', { waitUntil: 'networkidle' });
    assert.equal(await p.locator('.preview-bar').count(), 0);
  });

  // 後台
  await step('後台登入（展示帳號）並看到儀表板', async () => {
    await p.goto(BASE + '/admin/', { waitUntil: 'networkidle' });
    await p.click('#signin');
    await p.waitForSelector('.stats');
  });
  await step('商品：含療效字詞不能公開；修改後可公開並出現在前台', async () => {
    await p.goto(BASE + '/admin/#products'); await p.waitForSelector('[data-new]');
    await p.click('[data-new]');
    await p.fill('[name=name]', 'E2E 測試魚油');
    await p.selectOption('[name=floor]', '1F');
    await p.fill('[name=summary]', '幫助降血壓');
    await p.check('[name=visible]'); await p.check('[name=reviewed]');
    await p.click('form.edit button[type=submit]');
    await p.waitForSelector('[data-err]:not([hidden])');
    assert.match(await p.textContent('[data-err]'), /降血壓/);
    await p.fill('[name=summary]', '常見保健品類別，成分與標示說明');
    await p.click('form.edit button[type=submit]');
    await p.waitForSelector('#dlg:not([open])', { state: 'attached' });
    await p.goto(BASE + '/products/', { waitUntil: 'networkidle' });
    await p.waitForSelector('.product');
    assert.ok(await p.locator('.product h3', { hasText: 'E2E 測試魚油' }).count());
  });
  await step('店家資訊：設定 LINE ID 與開放二樓分類，前台立即反映', async () => {
    await p.goto(BASE + '/admin/#store'); await p.waitForSelector('form.edit');
    await p.fill('[name="v.LINE ID"]', '@jijia-test');
    await p.selectOption('[name="v.生態造景"]', '已啟用');
    await p.click('form.edit button[type=submit]');
    await p.waitForTimeout(400);
    await p.goto(BASE + '/?floor=2f', { waitUntil: 'networkidle' });
    await p.waitForSelector('[data-open2f] li');
    assert.equal(await p.locator('[data-open2f] li').count(), 1);
    assert.equal(await p.isVisible('.plaque [data-line]'), true);
  });
  await step('詢問清單：加入、帶入 LINE 訊息（不視為已送出）、用表單送出、後台收到', async () => {
    await p.goto(BASE + '/products/', { waitUntil: 'networkidle' });
    await p.click('[data-add]');
    await p.click('[data-open-list]');
    const href = await p.getAttribute('[data-line-send]', 'href');
    assert.match(href, /^https:\/\/line\.me\/R\/oaMessage\/%40jijia-test\/\?/);
    assert.equal(await p.isVisible('[data-line-how]'), true);
    await p.click('[data-list-drawer] details summary');
    await p.fill('#lq-contact', '0912-000-000');
    await p.check('[data-list-drawer] [name=consent]');
    await p.click('[data-list-drawer] [data-inquiry-form] button[type=submit]');
    await p.waitForFunction(() => /已送出/.test(document.querySelector('[data-list-empty]').textContent));
    assert.equal(await p.isVisible('[data-list-empty]'), true);
    await p.goto(BASE + '/admin/#inquiries'); await p.waitForSelector('.card');
    assert.match(await p.textContent('.card'), /0912-000-000/);
  });
  await step('預覽：草稿消息只有後台預覽權杖看得到', async () => {
    await p.goto(BASE + '/admin/#news'); await p.waitForSelector('[data-new]');
    await p.click('[data-new]');
    await p.fill('[name=title]', 'E2E 草稿消息');
    await p.click('form.edit button[type=submit]');
    await p.waitForTimeout(500);
    const page2 = await ctx.newPage();
    await page2.goto(BASE + '/news/', { waitUntil: 'networkidle' });
    assert.equal(await page2.locator('text=E2E 草稿消息').count(), 0);
    const [pv] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-prev] >> nth=0').catch(() => p.locator('button', { hasText: '預覽' }).first().click())]);
    await pv.waitForLoadState('networkidle');
    await pv.goto(BASE + '/news/', { waitUntil: 'networkidle' });
    await pv.waitForSelector('.preview-bar');
    assert.ok(await pv.locator('text=E2E 草稿消息').count());
  });
  await step('刪除為軟刪除並可復原', async () => {
    await p.goto(BASE + '/admin/#products'); await p.waitForSelector('[data-del]');
    p.once('dialog', (d) => d.accept());
    const before = await p.locator('[data-del]').count();
    await p.locator('[data-del]').first().click();
    await p.waitForTimeout(500);
    assert.equal(await p.locator('[data-del]').count(), before - 1);
    await p.check('[data-showdel]');
    await p.locator('[data-undel]').first().click();
    await p.waitForTimeout(500);
  });
  await step('英文頁：未確認的譯文以中文顯示並標示', async () => {
    await p.goto(BASE + '/en/products/', { waitUntil: 'networkidle' });
    await p.waitForSelector('.product');
    assert.ok(await p.locator('.product .fallback-note').count(), '新增的商品沒有英文，應標示');
  });
  await step('沒有 JavaScript 錯誤', async () => { assert.deepEqual(errors.filter((e) => !/favicon/.test(e)), []); });
  await b.close();
  for (const r of results) console.log(r.join('  '));
  process.exit(results.some((r) => r[0] === 'FAIL') ? 1 : 0);
})();
