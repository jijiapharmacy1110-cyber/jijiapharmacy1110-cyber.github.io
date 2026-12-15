// 展示版資料層：把同一支伺服器程式（src/router.js）放在瀏覽器裡跑，資料存在 localStorage。
// 只在 dist-demo 建置版本中存在；正式版不包含這個檔案的相依程式。
import { createApp, memoryRate } from './src/router.js';
import { webStore } from './src/store.js';

const SEED_VERSION = 'seed-2026-12-15b';
export async function handler() {
  const store = webStore(localStorage);
  if (localStorage.getItem('jijia-demo:version') !== SEED_VERSION) {
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('jijia-demo:')) localStorage.removeItem(k); }
    const seed = await (await fetch(new URL('./src/seed-demo.json', import.meta.url))).json();
    for (const [col, docs] of Object.entries(seed)) for (const d of docs) await store.put(col, d.id, d);
    localStorage.setItem('jijia-demo:version', SEED_VERSION);
  }
  // 展示版的「登入」：固定一組測試帳號，只存在這台瀏覽器
  const demoAuth = async (t) => (t === 'demo-token' ? { uid: 'demo-admin', email: 'demo@jijia.test' } : null);
  return createApp({ store, demoAuth, previewSecret: 'demo-preview-secret-not-for-production-0000', rate: memoryRate() });
}
