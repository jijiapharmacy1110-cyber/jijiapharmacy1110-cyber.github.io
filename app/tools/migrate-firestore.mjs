// 正式資料遷移（只在店家確認後、由店家或維護者手動執行；預設只「試跑」不寫入）
//   FIREBASE_SERVICE_ACCOUNT_FILE=./service-account.json node tools/migrate-firestore.mjs          # 試跑，列出會做的事
//   FIREBASE_SERVICE_ACCOUNT_FILE=./service-account.json node tools/migrate-firestore.mjs --apply  # 真的寫入
// 會做的事（不刪除任何既有資料）：
//   1) products、news：依舊欄位 published 補上 visible／reviewed（published=true → 兩者皆 true，維持現有公開狀態）
//   2) members：吉多、喜多、嚕嚕若不存在就建立（照片沿用網站 assets，既有譯文）
//   3) species：查證過的 8 筆物種，若不存在就以「待審核」建立（reviewed=false，不會公開）
//   4) settings/home：若不存在就建立預設值
// 執行前請先在後台「網站設定與備份」下載備份，或用 Firebase 控制台匯出。
import { readFileSync } from 'node:fs';
import { firestoreStore } from '../src/firestore.js';
const apply = process.argv.includes('--apply');
const sa = JSON.parse(readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_FILE, 'utf8'));
const db = firestoreStore({ projectId: process.env.FIREBASE_PROJECT_ID || sa.project_id, serviceAccount: sa });
const seed = JSON.parse(readFileSync(new URL('../src/seed-data.json', import.meta.url)));
const now = new Date().toISOString();
const plan = [];
for (const col of ['products', 'news']) for (const d of await db.list(col)) {
  if (d.visible === undefined || d.reviewed === undefined) plan.push(['patch', col, d.id, { visible: d.published === true, reviewed: d.published === true, migratedAt: now }]);
}
for (const col of ['members', 'species']) {
  const have = new Set((await db.list(col)).map((d) => d.id));
  for (const d of seed[col]) if (!have.has(d.id)) plan.push(['put', col, d.id, { ...d, ...(col === 'species' ? { reviewed: false } : {}), createdAt: now, updatedAt: now, updatedBy: 'migration' }]);
}
if (!(await db.get('settings', 'home'))) plan.push(['put', 'settings', 'home', seed.settings.find((s) => s.id === 'home')]);
for (const [op, col, id, data] of plan) {
  console.log(`${apply ? '寫入' : '試跑'}：${op} ${col}/${id}${op === 'patch' ? ' ' + JSON.stringify(data) : ''}`);
  if (apply) await (op === 'patch' ? db.patch(col, id, data) : db.put(col, id, data));
}
console.log(`共 ${plan.length} 項。${apply ? '已完成。' : '這是試跑，沒有寫入任何資料。加上 --apply 才會寫入。'}`);
