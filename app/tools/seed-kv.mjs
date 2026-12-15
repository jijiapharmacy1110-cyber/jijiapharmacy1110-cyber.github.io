// 把種子資料轉成 wrangler kv bulk put 用的 JSON（本機或預覽環境用；不會碰 Firestore 正式資料）
// node tools/seed-kv.mjs [--demo] > /tmp/kv.json && npx wrangler kv bulk put --binding JIJIA_KV --local /tmp/kv.json
import { readFileSync } from 'node:fs';
const demo = process.argv.includes('--demo');
const seed = JSON.parse(readFileSync(new URL(`../src/${demo ? 'seed-demo' : 'seed-data'}.json`, import.meta.url)));
const out = [];
for (const [col, docs] of Object.entries(seed)) for (const { id, ...d } of docs) out.push({ key: `db:${col}/${id}`, value: JSON.stringify(d) });
process.stdout.write(JSON.stringify(out));
