/* Visitor language, shared by the public pages. Form input stays on the page. */
(() => {
  'use strict';
  const phrases = window.JIJIA_PHRASES;
  const preferenceKey = 'jijia-language';
  const picker = document.querySelector('[data-language-picker]');
  const staticText = [];
  const attributes = [];
  const links = [];
  const messages = new Map();
  const publicPage = /^(?:index|about|boarding|contact|nature|news|pharmacy|privacy|products|404)(?:\.html)?$/;
  function supported(value) {
    if (value === 'zh' || value === 'zh-TW') return 'zh-Hant';
    return ['zh-Hant', 'en', 'ja'].includes(value) ? value : '';
  }
  function saved() {
    try { return supported(localStorage.getItem(preferenceKey)); }
    catch (_) { return ''; }
  }
  function remember(value) {
    try { localStorage.setItem(preferenceKey, value); } catch (_) { /* The URL also carries the choice. */ }
  }
  const requested = supported(new URL(location.href).searchParams.get('lang'));
  let language = requested || saved() || 'zh-Hant';
  let explicit = !!requested || language !== 'zh-Hant';
  if (requested) remember(requested);

  function text(source, locale = language) {
    if (typeof source !== 'string' || locale === 'zh-Hant') return source;
    const key = source.trim();
    if (!Object.prototype.hasOwnProperty.call(phrases, key)) return source;
    return source.replace(key, () => phrases[key][locale === 'en' ? 0 : 1]);
  }
  function format(source, args) {
    return text(source).replace(/\{(\w+)\}/g, (match, key) =>
      Object.prototype.hasOwnProperty.call(args || {}, key) ? String(args[key]) : match);
  }
  function write(node, source, args) {
    if (!source) messages.delete(node);
    else messages.set(node, {source, args});
    node.textContent = format(source, args);
  }
  function link(raw) {
    if (!raw || raw.startsWith('#')) return raw;
    let url;
    try { url = new URL(raw, document.baseURI); } catch (_) { return raw; }
    const path = url.pathname.split('/').pop();
    if (url.origin !== location.origin || (path && !publicPage.test(path))) return raw;
    if (!explicit) return raw;
    url.searchParams.set('lang', language === 'zh-Hant' ? 'zh' : language);
    return url.pathname + url.search + url.hash;
  }
  function localizedField(record, key, locale = language) {
    const local = record.translations && record.translations[locale];
    const override = local && typeof local[key] === 'string' && local[key].trim();
    return override || text(record[key] || '', locale);
  }
  function collect() {
    // Capture original copy once, before catalog data and user input arrive.
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.parentElement || node.parentElement.closest('script, style, noscript, textarea, [translate="no"], [data-language-picker]')) continue;
      if (Object.prototype.hasOwnProperty.call(phrases, node.nodeValue.trim())) staticText.push([node, node.nodeValue]);
    }
    document.querySelectorAll('[aria-label], [alt], [placeholder], [title], meta[content]').forEach(el => {
      for (const name of ['aria-label', 'alt', 'placeholder', 'title', 'content']) {
        const original = el.getAttribute(name);
        if (original && Object.prototype.hasOwnProperty.call(phrases, original.trim())) attributes.push([el, name, original]);
      }
    });
    document.querySelectorAll('a[href]:not([data-href])').forEach(a => links.push([a, a.getAttribute('href')]));
  }
  function apply() {
    document.documentElement.lang = language;
    if (picker) picker.value = language;
    staticText.forEach(([node, original]) => { if (node.isConnected) node.nodeValue = text(original); });
    attributes.forEach(([el, name, original]) => el.setAttribute(name, text(original)));
    links.forEach(([a, raw]) => a.setAttribute('href', link(raw)));
    const og = document.querySelector('meta[property="og:locale"]');
    if (og) og.content = {en:'en_US', ja:'ja_JP', 'zh-Hant':'zh_TW'}[language];
    messages.forEach((entry, node) => {
      if (node.isConnected) node.textContent = format(entry.source, entry.args);
      else messages.delete(node);
    });
  }
  function select(value) {
    if (!supported(value)) return;
    language = supported(value);
    explicit = true;
    remember(language);
    const url = new URL(location.href);
    url.searchParams.set('lang', language === 'zh-Hant' ? 'zh' : language);
    try { history.replaceState(history.state, '', url); } catch (_) { /* Local previews may restrict history. */ }
    apply();
    document.dispatchEvent(new Event('jijia:language'));
  }
  window.JijiaLanguage = {text, format, write, link, field: localizedField, get current() { return language; }};
  collect();
  apply();
  if (picker) {
    picker.closest('label').hidden = false;
    picker.addEventListener('change', () => select(picker.value));
  }
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    const next = supported(new URL(location.href).searchParams.get('lang')) || saved() || 'zh-Hant';
    if (next !== language) select(next);
  });
})();
