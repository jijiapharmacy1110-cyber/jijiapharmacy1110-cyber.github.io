// 公開規則與法規防呆（沿用現行站 core.js 的字詞與邏輯）
import { COLLECTIONS, LANGS } from './schema.js';

// 藥品／處方：不可列入商品目錄，也不可加入詢問清單
export const DRUG_PATTERN = /(處方|成藥|西藥|指示藥|管制藥|藥品|藥物|醫師開立)/;
const DRUG_PATTERN_FOREIGN = /処方薬|医療用医薬品|一般用医薬品|医薬品|\b(prescription drugs?|prescription medicines?|OTC medicines?|OTC drugs?|over.the.counter (?:medicines?|drugs?))\b/i;
// 疑似醫療效能或誇大宣稱
export const CLAIM_TERMS = ['治療', '治癒', '根治', '療效', '神效', '特效', '包治', '抗癌', '防癌',
  '降血壓', '降血糖', '降血脂', '降膽固醇', '三高', '消炎', '退燒', '保證有效', '100%有效'];
const CLAIM_FOREIGN = /治癒|根治|治療|がん予防|血圧を下げ|血糖値を下げ|必ず効く|\b(cures?|miracle cures?|guaranteed effective|prevents? cancer|lowers? (?:blood (?:pressure|sugar)|cholesterol))\b/i;

export const findClaims = (text) => CLAIM_TERMS.filter((t) => String(text || '').includes(t));

const TEXT_KEYS = { products: ['name', 'category', 'brand', 'summary', 'spec', 'notice'], news: ['title', 'body'], species: ['name', 'intro', 'origin', 'habitat', 'diet', 'behavior'], members: ['name', 'role', 'intro'] };

/** 內容問題（不含顯示／審核開關）。有問題就不能公開。 */
export function contentIssues(col, d) {
  const issues = [];
  const spec = COLLECTIONS[col];
  if (!spec) return issues;
  if (!String(d[spec.title] || '').trim()) issues.push('缺少' + (spec.fields.find((f) => f.key === spec.title)?.label || '名稱'));
  const keys = TEXT_KEYS[col] || [];
  const zh = keys.map((k) => d[k] || '').join('\n');
  if (col === 'products' && DRUG_PATTERN.test(`${d.category || ''} ${d.name || ''}`)) issues.push('類別／名稱含藥品相關字詞，不可列入商品目錄');
  const claims = findClaims(zh);
  if (claims.length) issues.push('文案含疑似醫療效能字詞：' + claims.join('、'));
  for (const lang of ['en', 'ja']) {
    const t = d.translations?.[lang];
    if (!t) continue;
    const label = lang === 'ja' ? '日文' : '英文';
    const words = keys.map((k) => t[k] || '').join(' ');
    if (col === 'products' && DRUG_PATTERN_FOREIGN.test(`${t.name || ''} ${t.category || ''}`)) issues.push(label + '類別／名稱含藥品相關字詞');
    if (findClaims(words).length || CLAIM_FOREIGN.test(words)) issues.push(label + '文案含疑似醫療效能字詞');
  }
  if (col === 'species' && !(Array.isArray(d.sources) && d.sources.some((s) => s && /^https:\/\//.test(s.url || '')))) issues.push('沒有可查證的資料來源');
  return issues;
}

/** 這筆商品能不能加入詢問清單 */
export function inquirable(d) {
  return d.inquirable !== false && !DRUG_PATTERN.test(`${d.category || ''} ${d.name || ''}`);
}

const t = (v) => (v ? Date.parse(v) : NaN);
// 舊資料（現行站建立、還沒有 visible／reviewed 欄位）沿用原本的 published 判斷，切換時不會讓已公開內容消失
const legacyFlags = (d) => (d.visible === undefined && d.reviewed === undefined ? { visible: d.published === true, reviewed: d.published === true } : { visible: d.visible === true, reviewed: d.reviewed === true });
/** 公開條件：顯示＝是、已審核＝是、未刪除、在排程時間內、沒有內容問題 */
export function isPublic(col, d, now = Date.now()) {
  if (!d || d.deletedAt) return false;
  const f = legacyFlags(d);
  if (!f.visible || !f.reviewed) return false;
  const a = t(d.publishAt), b = t(d.unpublishAt);
  if (!Number.isNaN(a) && a > now) return false;
  if (!Number.isNaN(b) && b <= now) return false;
  return contentIssues(col, d).length === 0;
}

/** 現行站使用的 published 欄位：在切換前保持同步，舊站才能照常運作 */
export const legacyPublished = (col, d, now) => isPublic(col, d, now);

/** 發布狀態文字（後台用） */
export function stateOf(col, d, now = Date.now()) {
  if (d.deletedAt) return { key: 'deleted', label: '已刪除' };
  const f = legacyFlags(d);
  if (!f.visible) return { key: 'draft', label: '草稿' };
  if (!f.reviewed) return { key: 'review', label: '待審核' };
  if (contentIssues(col, d).length) return { key: 'blocked', label: '被防呆擋下' };
  const a = t(d.publishAt), b = t(d.unpublishAt);
  if (!Number.isNaN(a) && a > now) return { key: 'scheduled', label: '排程中' };
  if (!Number.isNaN(b) && b <= now) return { key: 'expired', label: '已下架' };
  return { key: 'live', label: '公開中' };
}

/**
 * 依語言輸出內容。翻譯必須「人工確認」(translations[lang].reviewed === true) 才會使用；
 * 否則回傳中文並標記 fallback，前台會顯示「此內容暫以中文顯示」。
 */
export function localize(col, d, lang) {
  const spec = COLLECTIONS[col];
  const out = {};
  let fallback = false;
  const tr = lang !== 'zh' ? d.translations?.[lang] : null;
  // 現行站已公開的舊資料，譯文本來就在線上顯示，視為已確認
  const ok = tr && (tr.reviewed === true || (d.visible === undefined && d.reviewed === undefined && d.published === true));
  for (const f of spec.fields) {
    if (f.type === 'media' || f.type === 'photos' || f.type === 'sources') continue;
    let v = d[f.key];
    if (f.i18n && lang !== 'zh') {
      const tv = ok ? tr[f.key] : '';
      if (tv) v = tv; else if (v) fallback = true;
    }
    if (v !== undefined && v !== '') out[f.key] = v;
  }
  out.lang = fallback ? 'zh' : lang;
  out.fallback = fallback;
  return out;
}

/** 公開輸出：只留欄位白名單，不帶任何後台欄位 */
export function project(col, d, lang) {
  const o = { id: d.id, ...localize(col, d, lang) };
  if (Array.isArray(d.images)) o.images = d.images.filter((m) => m && m.id).map((m) => ({ id: m.id, w: m.w, h: m.h, alt: m.alt?.[lang] || m.alt?.zh || '' }));
  if (col === 'members' && Array.isArray(d.photos)) o.photos = d.photos.filter((p) => p && (p.id || p.src)).map((p) => ({ id: p.id, src: p.src, w: p.w, h: p.h, alt: p.alt?.[lang] || p.alt?.zh || '' }));
  if (col === 'species' && Array.isArray(d.sources)) o.sources = d.sources.filter((s) => s && /^https:\/\//.test(s.url || '')).map((s) => ({ title: String(s.title || s.url).slice(0, 200), url: s.url }));
  if (col === 'products') o.inquirable = inquirable(d);
  // 現行站「圖片」欄（網址或 assets/products/ 檔名）
  if (col === 'products' && !(o.images || []).length && d.imageUrl) {
    const v = String(d.imageUrl).trim();
    const src = /^https:\/\/[^\s"'<>]+$/.test(v) ? v : /^[A-Za-z0-9_\-][A-Za-z0-9_\-./]*$/.test(v) && !v.includes('..') ? (v.startsWith('assets/') ? '/' + v : '/assets/products/' + v) : '';
    if (src) o.images = [{ src, alt: '' }];
  }
  if (col === 'members') o.autoplay = d.autoplay === true;
  return o;
}

/** 缺少的翻譯（後台多語系頁用） */
export function missingTranslations(col, d) {
  const spec = COLLECTIONS[col];
  const keys = spec.fields.filter((f) => f.i18n && d[f.key]).map((f) => f.key);
  const out = {};
  for (const lang of LANGS.filter((l) => l !== 'zh')) {
    const tr = d.translations?.[lang] || {};
    const missing = keys.filter((k) => !tr[k]);
    out[lang] = { missing, reviewed: tr.reviewed === true };
  }
  return out;
}
