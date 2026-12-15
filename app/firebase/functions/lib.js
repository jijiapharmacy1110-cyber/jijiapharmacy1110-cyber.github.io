// 純函式：方便單獨測試，不依賴 Firebase 或網路
const crypto = require('crypto');

// LINE 通知文字：刻意不放訪客的聯絡方式，要看完整內容請登入後台
function inquiryText(d, adminUrl) {
  const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
  const lines = ['【吉佳官網】新洽詢', '類型：' + clip(d.type || '其他', 20)];
  if (d.name) lines.push('稱呼：' + clip(d.name, 40));
  if (d.lang === 'en' || d.lang === 'ja') lines.push('語言：' + (d.lang === 'en' ? '英文頁面送出' : '日文頁面送出'));
  if (d.item) lines.push('項目：' + clip(d.item, 60));
  lines.push('內容：' + clip(d.message, 120));
  lines.push('聯絡方式與完整內容請登入後台查看' + (adminUrl ? '：\n' + adminUrl : '。'));
  return lines.join('\n');
}

// 驗證 LINE webhook 簽章（HMAC-SHA256，base64）
function validSignature(rawBody, channelSecret, signature) {
  if (!rawBody || !channelSecret || !signature) return false;
  const expect = crypto.createHmac('sha256', channelSecret).update(rawBody).digest();
  let got;
  try { got = Buffer.from(String(signature), 'base64'); } catch (e) { return false; }
  return got.length === expect.length && crypto.timingSafeEqual(got, expect);
}

function sourceId(source) {
  if (!source) return '';
  return source.groupId || source.roomId || source.userId || '';
}

module.exports = { inquiryText, validSignature, sourceId };

// LINE 通知節流：同一個時間窗內超過上限就停止推播，避免被灌爆時用光 LINE 免費則數或產生費用。
// state：{ windowStart: 毫秒, count: 數字 }（存在 Firestore 的 meta/lineNotify，訪客讀寫不到）
// 回傳 { send: 是否推播這則, warn: 是否改送一則「暫停通知」提醒, next: 要寫回的 state }
function throttleDecision(state, now, limit, windowMs) {
  limit = Math.max(1, Number(limit) || 20);
  windowMs = Math.max(60000, Number(windowMs) || 3600000);
  const fresh = !state || typeof state.windowStart !== 'number' || now - state.windowStart >= windowMs || now < state.windowStart;
  const windowStart = fresh ? now : state.windowStart;
  const count = (fresh ? 0 : Number(state.count) || 0) + 1;
  return { send: count <= limit, warn: count === limit + 1, next: { windowStart, count } };
}

// LINE_TARGET_ID 還沒設定（空白或 none）時，才回覆聊天室 ID；設定好之後就不再回覆陌生人
function targetConfigured(v) {
  v = String(v || '').trim();
  return !!v && !/^(none|-|待設定)$/i.test(v);
}

module.exports.throttleDecision = throttleDecision;
module.exports.targetConfigured = targetConfigured;
