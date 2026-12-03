/* Language handling: IT is the default, EN the alternative.
   Order of preference: ?lang= in the URL, the visitor's saved choice,
   then the browser language on a first visit. */

const SUPPORTED = ['it', 'en'];
const DEFAULT_LANG = 'it';
const STORAGE_KEY = 'cd-lang';
const OG_LOCALES = { it: 'it_IT', en: 'en_GB' };

const dictionaries = {};
const listeners = [];
let lang = DEFAULT_LANG;

function pickInitialLanguage() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (SUPPORTED.includes(fromUrl)) return fromUrl;

  const saved = localStorage.getItem(STORAGE_KEY);
  if (SUPPORTED.includes(saved)) return saved;

  const browser = (navigator.languages?.[0] || navigator.language || '').toLowerCase();
  return browser.startsWith('en') ? 'en' : DEFAULT_LANG;
}

async function loadDictionary(code) {
  if (!dictionaries[code]) {
    const response = await fetch(`i18n/${code}.json`);
    if (!response.ok) throw new Error(`Missing translations for "${code}"`);
    dictionaries[code] = await response.json();
  }
  return dictionaries[code];
}

/** Looks up a dotted key ("cart.total") in the active language. */
export function t(key) {
  const value = key.split('.').reduce((node, part) => node?.[part], dictionaries[lang]);
  if (typeof value !== 'string') {
    console.warn(`[i18n] missing "${key}" in ${lang}.json`);
    return key;
  }
  return value;
}

/** Picks the right language from a { it, en } object in the product data. */
export function localized(field) {
  if (field == null) return '';
  if (typeof field === 'string') return field;
  return field[lang] ?? field[DEFAULT_LANG] ?? '';
}

export function currentLanguage() {
  return lang;
}

export function formatPrice(amount) {
  return new Intl.NumberFormat(t('meta.locale'), { style: 'currency', currency: 'EUR' }).format(amount);
}

export function onLanguageChange(callback) {
  listeners.push(callback);
}

function applyToDocument() {
  document.documentElement.lang = lang;
  document.title = t('meta.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  document.querySelector('meta[property="og:locale"]')?.setAttribute('content', OG_LOCALES[lang]);

  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });

  // data-i18n-attr="aria-label:nav.label; title:some.key"
  document.querySelectorAll('[data-i18n-attr]').forEach(el => {
    el.dataset.i18nAttr.split(';').forEach(pair => {
      const [attr, key] = pair.split(':').map(s => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });

  document.querySelectorAll('.lang-switch__option').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  });
}

function syncUrl() {
  const url = new URL(location.href);
  if (lang === DEFAULT_LANG) url.searchParams.delete('lang');
  else url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
}

export async function setLanguage(code) {
  if (!SUPPORTED.includes(code)) return;
  await loadDictionary(code);
  lang = code;
  localStorage.setItem(STORAGE_KEY, code);
  applyToDocument();
  syncUrl();
  listeners.forEach(callback => callback(code));
}

export async function initI18n() {
  lang = pickInitialLanguage();
  await loadDictionary(lang);
  applyToDocument();

  document.querySelectorAll('.lang-switch__option').forEach(button => {
    button.addEventListener('click', () => setLanguage(button.dataset.lang));
  });
}
