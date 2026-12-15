# 吉佳藥局 JIJIA PHARMACY｜官網與管理後台（2026 改版）

一樓社區藥局、二樓自然與特寵生活空間。繁體中文、English、日本語三語官網，加上以 Google 帳號登入的管理後台。部署在 Cloudflare Pages，資料存在現有的 Firebase（Firestore）。

## 資料夾
```
app/
├─ site/            建置好的網站（Cloudflare Pages 的輸出資料夾，可直接部署）
├─ functions/       Cloudflare Pages Functions：/api/* 與 /media/*
├─ src/             共用程式：router（API）、policy（公開規則與法規防呆）、schema、auth、firestore、store
├─ web/             原始的 CSS、前台 JS、後台（admin/）
├─ tools/           建置：build.mjs、pages.mjs（三語頁面）、i18n.mjs、illustrations.mjs（原創線稿）、字型子集、種子資料、正式資料遷移
├─ firebase/        Firestore 規則（現行版與切換後版本）、LINE 通知雲端函式（含 12/15 資安修補）
├─ test/            單元與 API 測試、展示版端對端測試、無障礙與 Lighthouse
├─ wrangler.toml    Cloudflare 設定（KV id 請換成自己的）
└─ .dev.vars.example
```

## 本機啟動
需要 Node.js 20 以上。
```
cd app
npm ci
cp .dev.vars.example .dev.vars          # 填 PREVIEW_SECRET
npm run build                           # 產生 site/（三語 33 頁＋後台）
node tools/seed-kv.mjs > /tmp/kv.json && npx wrangler kv bulk put --binding JIJIA_KV --local /tmp/kv.json
npm run dev                             # http://127.0.0.1:8788
```
本機使用 KV（不連正式資料）。後台登入需要真正的 Firebase 帳號；要在本機試後台，請用展示版：

### 展示版（不需要任何後端）
```
node tools/build.mjs --demo
cd dist-demo && python3 -m http.server 8803     # http://127.0.0.1:8803/、/admin/（按「以展示帳號登入」）
```
展示版把同一支 API 程式放在瀏覽器執行，資料存在 localStorage，內容含明確標示的開發測試資料。

## 測試
```
npm test                                               # 單元＋API 整合（17 項）
NODE_PATH=$(npm root -g) node test/e2e-demo.cjs http://127.0.0.1:8803   # 端對端（12 項）
NODE_PATH=$(npm root -g):./node_modules node test/a11y.cjs http://127.0.0.1:8788   # axe＋9 種寬度
CHROME_PATH=<chromium 路徑> node test/lighthouse.mjs http://127.0.0.1:8788
```

## 文件
- 部署：`../docs/deploy-cloudflare.md`
- 後台使用手冊：`../docs/admin-manual.md`
- 資料與 API：`../docs/data-api.md`
- 備份與還原：`../docs/backup-restore.md`
- 新舊功能對照：`../docs/feature-comparison.md`
- 缺少素材：`../docs/missing-assets.md`
- 設計系統：`../DESIGN.md`、產品脈絡：`../PRODUCT.md`
- Impeccable 評估：`../docs/impeccable/`

## 安全重點
- 前端沒有任何密碼、金鑰或 Token；服務帳戶與預覽密鑰只在 Cloudflare 加密環境變數。
- 公開 API 只輸出「顯示＝是、已審核＝是、在排程內、沒有法規問題」的內容與白名單欄位。
- 管理 API 驗證 Firebase ID Token 簽章，並檢查 `admins/{uid}`。
- 預覽需要後台簽發的 30 分鐘權杖；只加 `?preview=1` 沒有作用。
- 不提供線上購物或付款；藥品不能加入詢問清單。
