// 資料結構定義：伺服器端驗證與後台表單共用。
// type: text | textarea | number | bool | select | date | datetime | url | tags | media | sources | photos
// i18n: true 代表這個欄位有英文、日文翻譯（存在 translations.en / translations.ja）

export const LANGS = ['zh', 'en', 'ja'];
export const LANG_LABEL = { zh: '繁體中文', en: 'English', ja: '日本語' };

// 每一筆可發布的內容都有這組欄位（發布流程）
export const WORKFLOW = [
  { key: 'visible', type: 'bool', label: '顯示', hint: '勾選＝要在網站上顯示' },
  { key: 'reviewed', type: 'bool', label: '已審核', hint: '確認內容與法規用語後勾選；「顯示」與「已審核」都勾選才會公開' },
  { key: 'publishAt', type: 'datetime', label: '排程上架時間', hint: '留空＝立即' },
  { key: 'unpublishAt', type: 'datetime', label: '排程下架時間', hint: '留空＝不下架' },
];

export const PRODUCT_STATUSES = ['', '供應中', '洽詢中', '暫無供應'];
export const SERVICE_STATUSES = ['已啟用', '洽詢中', '規劃中', '暫停'];
export const SITE_STATES = ['籌備中', '已開幕', '暫停營業'];

export const COLLECTIONS = {
  products: {
    label: '商品與類別',
    title: 'name',
    order: (a, b) => (a.order ?? 9999) - (b.order ?? 9999),
    fields: [
      { key: 'name', type: 'text', label: '名稱', max: 60, required: true, i18n: true },
      { key: 'code', type: 'text', label: '編號', max: 20 },
      { key: 'floor', type: 'select', label: '樓層', options: ['1F', '2F'], required: true },
      { key: 'category', type: 'text', label: '類別', max: 30, i18n: true },
      { key: 'brand', type: 'text', label: '品牌', max: 40, i18n: true },
      { key: 'summary', type: 'textarea', label: '簡介', max: 200, i18n: true, hint: '卡片上的一兩句說明，不寫療效或保證' },
      { key: 'spec', type: 'text', label: '規格', max: 80, i18n: true },
      { key: 'species', type: 'text', label: '適用物種', max: 80, i18n: true },
      { key: 'status', type: 'select', label: '供應狀態', options: PRODUCT_STATUSES },
      { key: 'price', type: 'text', label: '價格（選填）', max: 30 },
      { key: 'notice', type: 'textarea', label: '注意事項', max: 400, i18n: true },
      { key: 'images', type: 'media', label: '圖片', max: 4 },
      { key: 'featured', type: 'bool', label: '首頁精選' },
      { key: 'inquirable', type: 'bool', label: '可加入詢問清單', hint: '藥品與受限制品項不可勾選；系統也會自動擋下' },
      { key: 'order', type: 'number', label: '排序', hint: '數字小的排前面' },
    ],
  },
  news: {
    label: '最新消息',
    title: 'title',
    order: (a, b) => (b.pinned === true) - (a.pinned === true) || String(b.date).localeCompare(String(a.date)),
    fields: [
      { key: 'title', type: 'text', label: '標題', max: 80, required: true, i18n: true },
      { key: 'date', type: 'date', label: '日期', required: true },
      { key: 'body', type: 'textarea', label: '內容', max: 4000, i18n: true, rows: 8 },
      { key: 'images', type: 'media', label: '圖片', max: 4 },
      { key: 'link', type: 'url', label: '相關連結（https）' },
      { key: 'pinned', type: 'bool', label: '置頂' },
    ],
  },
  species: {
    label: '生態圖鑑',
    title: 'name',
    order: (a, b) => (a.order ?? 9999) - (b.order ?? 9999) || String(a.scientificName).localeCompare(String(b.scientificName)),
    fields: [
      { key: 'slug', type: 'text', label: '網址代稱（英數與連字號）', max: 60, required: true, pattern: '^[a-z0-9-]+$' },
      { key: 'name', type: 'text', label: '中文名稱', max: 40, required: true, i18n: true },
      { key: 'scientificName', type: 'text', label: '學名', max: 80, required: true },
      { key: 'group', type: 'select', label: '分類群', options: ['爬蟲類', '兩棲類', '節肢動物', '魚類', '刺胞動物', '其他'] },
      { key: 'family', type: 'text', label: '科名', max: 80, i18n: true },
      { key: 'intro', type: 'textarea', label: '簡介', max: 600, i18n: true, rows: 4 },
      { key: 'origin', type: 'textarea', label: '原生分布', max: 300, i18n: true },
      { key: 'habitat', type: 'textarea', label: '棲地與環境', max: 400, i18n: true },
      { key: 'diet', type: 'textarea', label: '食性', max: 300, i18n: true },
      { key: 'size', type: 'text', label: '成體大小', max: 160, i18n: true },
      { key: 'behavior', type: 'textarea', label: '習性', max: 600, i18n: true },
      { key: 'conservation', type: 'text', label: '保育狀態（IUCN／CITES）', max: 200, i18n: true },
      { key: 'images', type: 'media', label: '圖片', max: 6 },
      { key: 'sources', type: 'sources', label: '資料來源', required: true, hint: '至少一筆可查證的來源；沒有來源不能審核通過' },
      { key: 'order', type: 'number', label: '排序' },
    ],
  },
  members: {
    label: '吉佳成員',
    title: 'name',
    order: (a, b) => (a.order ?? 9999) - (b.order ?? 9999),
    fields: [
      { key: 'slug', type: 'text', label: '代稱', max: 30, required: true, pattern: '^[a-z0-9-]+$' },
      { key: 'name', type: 'text', label: '名字', max: 20, required: true, i18n: true },
      { key: 'role', type: 'text', label: '職稱', max: 20, i18n: true },
      { key: 'intro', type: 'textarea', label: '介紹', max: 400, i18n: true },
      { key: 'photos', type: 'photos', label: '照片（只放這位成員自己的照片）', max: 20 },
      { key: 'autoplay', type: 'bool', label: '自動輪播' },
      { key: 'order', type: 'number', label: '排序' },
    ],
  },
};

// 網站設定（settings/site.values）；沿用現行站的中文鍵名，舊站可以繼續讀
export const SITE_FIELDS = [
  { group: '營業', key: '營業狀態', type: 'select', options: SITE_STATES },
  { group: '營業', key: '預計開幕日', type: 'text', max: 40 },
  { group: '營業', key: '全站公告', type: 'text', max: 120, i18n: true },
  { group: '營業', key: '營業時間', type: 'text', max: 60, i18n: true },
  { group: '營業', key: '藥師服務時段', type: 'text', max: 80, i18n: true },
  { group: '營業', key: '二樓開放時段', type: 'text', max: 80, i18n: true },
  { group: '聯絡', key: '電話', type: 'text', max: 20 },
  { group: '聯絡', key: '地址', type: 'text', max: 80 },
  { group: '聯絡', key: '交通方式', type: 'textarea', max: 400, i18n: true },
  { group: '聯絡', key: 'LINE ID', type: 'text', max: 40, hint: '官方帳號 ID，例如 @jijia（開通後填寫，用於帶入詢問清單）' },
  { group: '聯絡', key: 'LINE連結', type: 'url' },
  { group: '聯絡', key: 'Instagram連結', type: 'url' },
  { group: '聯絡', key: 'Threads連結', type: 'url' },
  { group: '聯絡', key: 'Facebook連結', type: 'url' },
  { group: '主體', key: '一樓經營主體', type: 'text', max: 60 },
  { group: '主體', key: '二樓經營主體', type: 'text', max: 60 },
  { group: '一樓服務狀態', key: '處方箋與慢箋', type: 'select', options: SERVICE_STATUSES },
  { group: '一樓服務狀態', key: '用藥諮詢', type: 'select', options: SERVICE_STATUSES },
  { group: '一樓服務狀態', key: '保健食品', type: 'select', options: SERVICE_STATUSES },
  { group: '一樓服務狀態', key: '居家醫材', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '特寵寄宿', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '飼養設備與耗材', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '生態造景', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '生物標本', type: 'select', options: SERVICE_STATUSES },
  { group: '二樓服務狀態', key: '參觀預約', type: 'select', options: SERVICE_STATUSES },
];
export const SERVICES_1F = ['處方箋與慢箋', '用藥諮詢', '保健食品', '居家醫材'];
export const SERVICES_2F = ['特寵寄宿', '飼養設備與耗材', '生態造景', '生物標本', '參觀預約'];

// 現行站 config.js 的預設值（後台沒填時使用，和舊站一致）
export const SITE_DEFAULTS = {
  '營業狀態': '籌備中', '營業時間': '09:00–22:00', '電話': '0972-960-069', '地址': '臺北市士林區中山北路六段746號',
  'Instagram連結': 'https://www.instagram.com/jijia_pharmacy_1110/', 'Threads連結': 'https://www.threads.net/@jijia_pharmacy_1110',
  '處方箋與慢箋': '規劃中', '用藥諮詢': '規劃中', '保健食品': '規劃中', '居家醫材': '規劃中', '特寵寄宿': '規劃中',
  '飼養設備與耗材': '規劃中', '生態造景': '規劃中', '生物標本': '規劃中', '參觀預約': '規劃中',
};

// 首頁設定（settings/home）
export const HOME_FIELDS = [
  { key: 'lede', type: 'textarea', label: '主視覺下方的一段說明（選填，留空用預設文案）', max: 160, i18n: true },
  { key: 'showFloors', type: 'bool', label: '顯示「一樓與二樓」' },
  { key: 'showMembers', type: 'bool', label: '顯示「吉佳成員」' },
  { key: 'showZukan', type: 'bool', label: '顯示「生態圖鑑」精選' },
  { key: 'showProducts', type: 'bool', label: '顯示「精選商品」' },
  { key: 'showNews', type: 'bool', label: '顯示「最新消息」' },
];
export const HOME_DEFAULTS = { showFloors: true, showMembers: true, showZukan: true, showProducts: true, showNews: true };

export const INQUIRY_TYPES = ['寄宿', '商品', '造景與標本', '參觀', '其他'];
export const INQUIRY_STATUSES = ['new', 'doing', 'replied', 'closed'];
