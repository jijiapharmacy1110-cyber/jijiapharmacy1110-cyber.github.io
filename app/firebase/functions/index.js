// 吉佳藥局官網｜雲端函式（選用，需要 Firebase Blaze 方案）
//  1) notifyInquiry：有新洽詢時，推播一則 LINE 訊息給門市（每小時有上限，防止被灌爆）
//  2) lineWebhook ：設定期間，在 LINE 對官方帳號傳「ID」，會回覆這個聊天室的 ID
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret, defineString, defineInt } = require('firebase-functions/params');
const logger = require('firebase-functions/logger');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { inquiryText, validSignature, sourceId, throttleDecision, targetConfigured } = require('./lib');

initializeApp();

// 密碼與通知對象都存在 Google 的密碼管理服務（Secret Manager），不會寫進任何檔案
const LINE_TOKEN = defineSecret('LINE_CHANNEL_ACCESS_TOKEN');
const LINE_SECRET = defineSecret('LINE_CHANNEL_SECRET');
const LINE_TARGET = defineSecret('LINE_TARGET_ID');                     // 接收通知的 userId 或 groupId；還沒取得前填 none
const ADMIN_URL = defineString('ADMIN_URL', { default: '' });          // 例如 https://…github.io/jijia-pharmacy-web/admin.html（不是機密）
const NOTIFY_LIMIT = defineInt('LINE_NOTIFY_PER_HOUR', { default: 20 }); // 每小時最多推播幾則
const REGION = 'asia-east1';

async function line(path, token, body) {
  const res = await fetch('https://api.line.me/v2/bot/message/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('LINE ' + path + ' ' + res.status + ' ' + (await res.text()).slice(0, 200));
}

async function claimNotifySlot() {
  const ref = getFirestore().doc('meta/lineNotify');
  return getFirestore().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const d = throttleDecision(snap.exists ? snap.data() : null, Date.now(), NOTIFY_LIMIT.value(), 3600000);
    tx.set(ref, d.next);
    return d;
  });
}

exports.notifyInquiry = onDocumentCreated(
  { document: 'inquiries/{id}', region: REGION, secrets: [LINE_TOKEN, LINE_TARGET], retry: false },
  async (event) => {
    const data = event.data && event.data.data();
    const to = LINE_TARGET.value();
    if (!data) return;
    if (!targetConfigured(to)) { logger.warn('尚未設定 LINE_TARGET_ID，略過通知'); return; }
    try {
      const slot = await claimNotifySlot();
      if (slot.warn) {
        await line('push', LINE_TOKEN.value(), { to, messages: [{ type: 'text', text: '【吉佳官網】這一小時的新洽詢超過 ' + NOTIFY_LIMIT.value() + ' 則，可能是有人灌表單。已暫停 LINE 通知一小時，洽詢仍會存進後台，請登入查看。' + (ADMIN_URL.value() ? '\n' + ADMIN_URL.value() : '') }] });
        return;
      }
      if (!slot.send) { logger.warn('超過每小時通知上限，略過這則'); return; }
      await line('push', LINE_TOKEN.value(), { to, messages: [{ type: 'text', text: inquiryText(data, ADMIN_URL.value()) }] });
    } catch (e) {
      // 通知失敗不影響洽詢本身：資料已在後台，這裡只記錄錯誤
      logger.error('LINE 通知失敗', e.message);
    }
  }
);

exports.lineWebhook = onRequest(
  { region: REGION, secrets: [LINE_TOKEN, LINE_SECRET, LINE_TARGET] },
  async (req, res) => {
    if (req.method !== 'POST') { res.status(405).end(); return; }
    if (!validSignature(req.rawBody, LINE_SECRET.value(), req.get('x-line-signature'))) { res.status(401).end(); return; }
    // 通知對象設定好之後，就不再回覆任何人的聊天室 ID
    if (targetConfigured(LINE_TARGET.value())) { res.status(200).end(); return; }
    const events = (req.body && req.body.events) || [];
    for (const ev of events) {
      const text = ev.type === 'message' && ev.message && ev.message.type === 'text' ? String(ev.message.text).trim().toUpperCase() : '';
      if (text !== 'ID' || !ev.replyToken) continue;
      try {
        await line('reply', LINE_TOKEN.value(), { replyToken: ev.replyToken, messages: [{ type: 'text', text: '這個聊天室的 ID：\n' + sourceId(ev.source) }] });
      } catch (e) { logger.error('LINE 回覆失敗', e.message); }
    }
    res.status(200).end();
  }
);
