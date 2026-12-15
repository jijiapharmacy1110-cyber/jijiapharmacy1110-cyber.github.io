// 三語文字工具
// T(zh, en, ja)：如果現行站已有這句中文的翻譯（legacy-live/language-text.js，已公開、已審過），優先沿用；
// 否則使用這裡提供的新翻譯，並記錄到「新翻譯待審清單」，上線前請店家確認（醫療與健康相關文字尤其需要）。
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const w = {};
vm.runInNewContext(readFileSync(new URL('../../legacy-live/language-text.js', import.meta.url), 'utf8'), { window: w });
const PHRASES = w.JIJIA_PHRASES || {};
const EXTRA = JSON.parse(readFileSync(new URL('./translations-extra.json', import.meta.url), 'utf8'));
export const newTranslations = new Map();
export const missingTranslations = new Set();

export function T(zh, en, ja) {
  const old = PHRASES[zh];
  if (old) return { zh, en: old[0], ja: old[1], legacy: true };
  if (!en && !ja && EXTRA[zh]) [en, ja] = EXTRA[zh];
  if (en || ja) newTranslations.set(zh, { en, ja }); else missingTranslations.add(zh);
  return { zh, en: en || zh, ja: ja || zh };
}
export const pick = (v, lang) => (v && typeof v === 'object' && 'zh' in v ? v[lang] : v);

export const LANGS = ['zh', 'en', 'ja'];
export const HTML_LANG = { zh: 'zh-Hant-TW', en: 'en', ja: 'ja' };
export const OG_LOCALE = { zh: 'zh_TW', en: 'en_US', ja: 'ja_JP' };
export const PREFIX = { zh: '', en: '/en', ja: '/ja' };
export const LANG_NAME = { zh: '中文', en: 'EN', ja: '日本語' };
export const LANG_FULL = { zh: '繁體中文', en: 'English', ja: '日本語' };

// 介面文字（前端腳本也會用到的部分放在 CLIENT）
export const U = {
  brand: T('吉佳藥局', 'Jijia Pharmacy', '吉佳薬局'),
  skip: T('跳到主要內容', 'Skip to main content', '本文へ移動'),
  menu: T('選單', 'Menu', 'メニュー'),
  mainNav: T('主選單', 'Main menu', 'メインメニュー'),
  langNav: T('語言', 'Language', '言語'),
  home: T('首頁', 'Home', 'トップ'),
  pharmacy: T('藥局服務', 'Pharmacy', '薬局サービス'),
  nature: T('二樓自然空間', 'Upstairs nature space', '2階 自然のフロア'),
  boarding: T('特寵寄宿', 'Pet boarding', 'ペットのお預かり'),
  zukan: T('生態圖鑑', 'Field guide', '生き物図鑑'),
  members: T('吉佳成員', 'Meet the cats', '吉佳の仲間'),
  products: T('商品導覽', 'Catalog', '商品案内'),
  news: T('最新消息', 'News', 'お知らせ'),
  about: T('關於吉佳', 'About us', '吉佳について'),
  contact: T('聯絡與交通', 'Contact and directions', 'お問い合わせ・アクセス'),
  privacy: T('隱私權與網站使用說明', 'Privacy and site information', 'プライバシー・サイトのご利用について'),
  call: T('撥打電話', 'Call', '電話する'),
  directions: T('導航', 'Directions', '道順'),
  line: T('LINE 聯繫', 'Message on LINE', 'LINEで連絡'),
  copyAddr: T('複製地址', 'Copy address', '住所をコピー'),
  copied: T('已複製', 'Copied', 'コピーしました'),
  hours: T('營業時間', 'Opening hours', '営業時間'),
  address: T('地址', 'Address', '住所'),
  phone: T('電話', 'Phone', '電話'),
  status: T('營業狀態', 'Status', '営業状況'),
  afterOpen: T('開幕後適用', 'from opening day', '開店後'),
  pharmacistHours: T('藥師服務時段', 'Pharmacist hours', '薬剤師の対応時間'),
  upstairsHours: T('二樓開放時段', 'Upstairs visiting hours', '2階の開放時間'),
  addrForTaxi: T('給計程車司機看的地址', 'Address to show a taxi driver', 'タクシー運転手に見せる住所'),
  floor1: T('一樓', 'Ground floor', '1階'),
  floor2: T('二樓', 'Upstairs', '2階'),
  floor1Name: T('社區藥局', 'Community pharmacy', '地域の薬局'),
  floor2Name: T('自然與特寵生活空間', 'Nature and exotic-pet space', '自然とエキゾチックペットのフロア'),
  chooseFloor: T('選擇樓層', 'Choose a floor', 'フロアを選ぶ'),
  illus: T('插畫｜吉佳藥局剖面，非實景照片', 'Illustration: cross-section of the shop, not a photo', 'イラスト：店舗の断面図（写真ではありません）'),
  fallback: T('此內容暫以中文顯示', 'Shown in Chinese for now', 'この内容は中国語で表示しています'),
  more: T('看更多', 'See more', 'もっと見る'),
  footerNote: T('網站內容為一般資訊，不構成醫療建議。網站不提供藥品線上購買、付款或寄送。', 'Information on this site is general and is not medical advice. We do not sell, take payment for or ship medicines online.', '本サイトの内容は一般的な情報であり、医療上の助言ではありません。医薬品のオンライン販売・決済・配送は行っていません。'),
  follow: T('追蹤吉佳', 'Follow us', 'フォローする'),
  visit: T('來訪資訊', 'Visit', 'ご来店'),
  explore: T('探索', 'Explore', '見る'),
};

export const CLIENT = {
  statuses: { '已啟用': T('已啟用'), '洽詢中': T('洽詢中'), '規劃中': T('規劃中'), '暫停': T('暫停') },
  siteStates: { '籌備中': T('籌備中'), '已開幕': T('已開幕'), '暫停營業': T('暫停營業') },
  fallback: U.fallback,
  prev: T('上一張', 'Previous photo', '前の写真'),
  next: T('下一張', 'Next photo', '次の写真'),
  pause: T('暫停輪播', 'Pause', '一時停止'),
  play: T('播放輪播', 'Play', '再生'),
  full: T('放大', 'Full screen', '拡大'),
  close: T('關閉', 'Close', '閉じる'),
  photosOf: T('{name}的照片', 'Photos of {name}', '{name}の写真'),
  add: T('加入詢問清單', 'Add to inquiry list', '問い合わせリストに追加'),
  added: T('已在清單中', 'In your list', 'リストに追加済み'),
  notInquirable: T('此品項請來電或到店洽詢', 'Please call or visit to ask about this item', 'この品目はお電話または店頭でお問い合わせください'),
  list: T('詢問清單', 'Inquiry list', '問い合わせリスト'),
  listEmpty: T('清單是空的。在商品導覽按「加入詢問清單」即可加入。', 'Your list is empty. Use “Add to inquiry list” in the catalog.', 'リストは空です。商品案内の「問い合わせリストに追加」から追加できます。'),
  remove: T('移除', 'Remove', '削除'),
  qty: T('數量', 'Qty', '数量'),
  listMsgHead: T('您好，我想詢問以下品項：', 'Hello, I would like to ask about these items:', 'こんにちは。次の品目について問い合わせたいです：'),
  listMsgTail: T('請問目前是否有供應、規格與價格？謝謝。', 'Could you tell me about availability, specifications and price? Thank you.', '在庫・仕様・価格を教えていただけますか。よろしくお願いします。'),
  openLine: T('開啟 LINE 並帶入訊息', 'Open LINE with this message', 'メッセージを入れてLINEを開く'),
  copyMsg: T('複製訊息', 'Copy message', 'メッセージをコピー'),
  lineNote: T('開啟 LINE 後，訊息還沒有送出。請在 LINE 裡確認內容並按下傳送，門市才會收到。', 'Opening LINE does not send anything yet. Check the message in LINE and tap send so we receive it.', 'LINEを開いただけでは送信されません。LINEで内容を確認して送信ボタンを押してください。'),
  noLine: T('LINE 官方帳號開通前，請複製訊息後來電，或用下方表單送給門市。', 'Until our LINE account opens, copy the message and call us, or send it with the form below.', 'LINE公式アカウントの開設までは、メッセージをコピーしてお電話いただくか、下のフォームでお送りください。'),
  sendWeb: T('用網站表單送出', 'Send with the website form', 'サイトのフォームで送信'),
  clear: T('清空清單', 'Clear list', 'リストを空にする'),
  sent: T('已送出，門市收到後會依你留下的聯絡方式回覆。這是洽詢，不是訂單。', 'Sent. We will reply using the contact details you gave. This is an inquiry, not an order.', '送信しました。ご記入の連絡先にお返事します。これは問い合わせであり、注文ではありません。'),
  sending: T('送出中…', 'Sending…', '送信中…'),
  netErr: T('網路連線有問題，請稍後再試或直接來電。', 'Connection problem. Please try again later or call us.', '通信エラーです。時間をおいて再度お試しいただくか、お電話ください。'),
  loading: T('載入中…', 'Loading…', '読み込み中…'),
  noItems: T('目前沒有公開的項目。', 'Nothing is published here yet.', '現在公開中の項目はありません。'),
  all: T('全部', 'All', 'すべて'),
  preview: T('預覽模式：你看到的包含未公開內容，訪客看不到。', 'Preview mode: this includes unpublished content that visitors cannot see.', 'プレビュー：未公開の内容を含みます。訪問者には表示されません。'),
  demo: T('展示版：資料存在這台瀏覽器，內容含明確標示的開發測試資料，不是正式網站。', 'Demo: data is stored in this browser and includes labelled test data. This is not the live site.', 'デモ版：データはこのブラウザに保存され、テストデータを含みます。正式サイトではありません。'),
  sources: T('資料來源', 'Sources', '出典'),
  checked: T('查閱日期', 'checked', '確認日'),
  back: T('回到列表', 'Back to list', '一覧へ戻る'),
  closed2f: T('二樓的分類開放後會公布在這裡。現在歡迎先來電詢問。', 'Upstairs sections will be listed here once they open. Feel free to call us in the meantime.', '2階の各コーナーは開放後にここでお知らせします。それまではお電話でお気軽にどうぞ。'),
  langSuggest: T('要切換到你上次使用的語言嗎？', 'Switch to the language you used last time?', '前回使った言語に切り替えますか？'),
  yes: T('切換', 'Switch', '切り替える'),
  no: T('不用', 'No thanks', 'このまま'),
  pinned: T('置頂', 'Pinned', '固定'),
  required: T('請填寫這一欄', 'Please fill in this field', 'この項目を入力してください'),
  consentReq: T('請勾選同意後再送出', 'Please tick the box to agree before sending', '同意にチェックを入れてから送信してください'),
  contactShort: T('請留下完整的電話、Email 或 LINE ID', 'Please give a full phone number, email or LINE ID', '電話番号・メール・LINE IDを正しくご記入ください'),
  dateOrder: T('接回日不能早於入住日', 'Pick-up cannot be before check-in', 'お迎え日は預け入れ日より後にしてください'),
  zukanEmpty: T('圖鑑內容正在整理與審核，完成後會公布在這裡。', 'The field guide is being checked and will appear here once reviewed.', '図鑑の内容は確認中です。公開後にこちらに掲載します。'),
  family: T('科', 'Family', '科'),
  origin: T('原生分布', 'Native range', '原産地'),
  habitat: T('棲地與環境', 'Habitat', '生息環境'),
  diet: T('食性', 'Diet', '食性'),
  size: T('成體大小', 'Adult size', '成体の大きさ'),
  behavior: T('習性', 'Behaviour', '習性'),
  conservation: T('保育狀態', 'Conservation status', '保全状況'),
  scientific: T('學名', 'Scientific name', '学名'),
  price: T('價格', 'Price', '価格'),
  notice: T('注意事項', 'Please note', 'ご注意'),
  species: T('適用物種', 'Suitable for', '対象の生き物'),
};
