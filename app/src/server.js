// 依 Cloudflare 環境變數組出 app（Pages Functions 使用）
import { createApp, kvRate, memoryRate } from './router.js';
import { kvStore } from './store.js';
import { firestoreStore } from './firestore.js';
import { verifyFirebaseIdToken } from './auth.js';

let cached = null;
export function appFor(env) {
  const key = `${env.DATA_BACKEND}|${env.FIREBASE_PROJECT_ID}`;
  if (cached && cached.key === key) return cached.app;
  const backend = env.DATA_BACKEND || (env.FIREBASE_SERVICE_ACCOUNT ? 'firestore' : 'kv');
  let store;
  if (backend === 'firestore') {
    if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_SERVICE_ACCOUNT) throw new Error('缺少 FIREBASE_PROJECT_ID 或 FIREBASE_SERVICE_ACCOUNT');
    store = firestoreStore({ projectId: env.FIREBASE_PROJECT_ID, serviceAccount: env.FIREBASE_SERVICE_ACCOUNT });
  } else {
    if (!env.JIJIA_KV) throw new Error('缺少 JIJIA_KV（KV 綁定）');
    store = kvStore(env.JIJIA_KV);
  }
  const app = createApp({
    store,
    verifyIdToken: (t) => verifyFirebaseIdToken(t, env.FIREBASE_PROJECT_ID),
    previewSecret: env.PREVIEW_SECRET || '',
    turnstileSecret: env.TURNSTILE_SECRET || '',
    rate: env.JIJIA_KV ? kvRate(env.JIJIA_KV) : memoryRate(),
    allowedOrigins: String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  });
  cached = { key, app };
  return app;
}

/** 公開 GET 回應放進 Cloudflare 邊緣快取 60 秒 */
export async function withEdgeCache(ctx, run) {
  const req = ctx.request;
  const cacheable = req.method === 'GET' && !req.headers.get('authorization') && !req.headers.get('x-preview-token') && !new URL(req.url).searchParams.get('pt');
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  if (cacheable && cache) { const hit = await cache.match(req); if (hit) return hit; }
  const res = await run();
  if (cacheable && cache && res.status === 200 && /s-maxage|immutable/.test(res.headers.get('cache-control') || '')) ctx.waitUntil(cache.put(req, res.clone()));
  return res;
}
