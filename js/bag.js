/* The shopping bag: kept in localStorage, prices always read from the
   product data so a price change never leaves a stale total behind. */

import { t, localized, formatPrice, onLanguageChange } from './i18n.js';
import { findProduct } from './products.js';

const STORAGE_KEY = 'cd-bag';

let lines = [];          // [{ slug, size, qty }]
let shopUrl = '';
let lastFocused = null;

const $ = id => document.getElementById(id);

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
}

function restore() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    // Drop anything no longer in the catalogue.
    lines = stored.filter(line => findProduct(line.slug) && line.qty > 0);
  } catch {
    lines = [];
  }
}

function variantFor(line) {
  return findProduct(line.slug).variants.find(variant => variant.size === line.size);
}

function lineTotal(line) {
  return findProduct(line.slug).price * line.qty;
}

/** Shopify cart permalink, available once every variant has its Shopify ID. */
function checkoutUrl() {
  const ids = lines.map(line => variantFor(line)?.shopifyVariantId);
  if (!lines.length || ids.some(id => !id)) return null;
  return `${shopUrl}/cart/${lines.map((line, i) => `${ids[i]}:${line.qty}`).join(',')}`;
}

function iconButton(label, symbol, onClick, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.textContent = symbol;
  button.addEventListener('click', onClick);
  return button;
}

function renderLine(line, index) {
  const product = findProduct(line.slug);
  const name = localized(product.name);

  const item = document.createElement('li');
  item.className = 'bag-line';

  const thumb = document.createElement('img');
  thumb.className = 'bag-line__thumb';
  thumb.alt = '';
  thumb.width = 72;
  thumb.height = 96;
  thumb.addEventListener('error', () => thumb.classList.add('is-missing'), { once: true });
  thumb.src = product.images?.[0] ?? '';

  const info = document.createElement('div');
  info.className = 'bag-line__info';

  const title = document.createElement('p');
  title.className = 'bag-line__name';
  title.textContent = name;

  const meta = document.createElement('p');
  meta.className = 'bag-line__meta';
  meta.textContent = `${t('cart.size')}: ${line.size ?? t('product.oneSize')}`;

  const qty = document.createElement('div');
  qty.className = 'bag-line__qty';
  const count = document.createElement('span');
  count.textContent = line.qty;
  count.setAttribute('aria-live', 'polite');
  qty.append(
    iconButton(`${t('cart.decrease')}: ${name}`, '−', () => changeQty(index, -1), 'bag-line__step'),
    count,
    iconButton(`${t('cart.increase')}: ${name}`, '+', () => changeQty(index, 1), 'bag-line__step'),
  );

  info.append(title, meta, qty);

  const side = document.createElement('div');
  side.className = 'bag-line__side';
  const price = document.createElement('p');
  price.className = 'bag-line__price';
  price.textContent = formatPrice(lineTotal(line));
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'bag-line__remove';
  remove.textContent = t('cart.remove');
  remove.setAttribute('aria-label', `${t('cart.remove')}: ${name}`);
  remove.addEventListener('click', () => removeLine(index));
  side.append(price, remove);

  item.append(thumb, info, side);
  return item;
}

function render() {
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const countEl = $('bagCount');
  countEl.textContent = count;
  countEl.classList.toggle('is-empty', count === 0);

  const list = $('bagLines');
  list.replaceChildren(...lines.map(renderLine));
  $('bagEmpty').hidden = lines.length > 0;
  $('bagFoot').hidden = lines.length === 0;
  $('bagTotal').textContent = formatPrice(lines.reduce((sum, line) => sum + lineTotal(line), 0));

  const url = checkoutUrl();
  const checkout = $('bagCheckout');
  checkout.hidden = !url;
  if (url) checkout.href = url;
  $('bagPending').hidden = Boolean(url);
}

function changeQty(index, delta) {
  lines[index].qty += delta;
  if (lines[index].qty <= 0) lines.splice(index, 1);
  save();
  render();
}

function removeLine(index) {
  lines.splice(index, 1);
  save();
  render();
  $('bag').querySelector('.bag__close').focus();
}

export function addToBag(slug, size) {
  const existing = lines.find(line => line.slug === slug && line.size === size);
  if (existing) existing.qty += 1;
  else lines.push({ slug, size, qty: 1 });
  save();
  render();
  bumpCount();
}

function bumpCount() {
  const countEl = $('bagCount');
  countEl.classList.remove('is-bumped');
  void countEl.offsetWidth; // restart the animation
  countEl.classList.add('is-bumped');
}

/* Everything outside the dialog becomes inert while it's open,
   which keeps keyboard focus inside the bag. */
function setPageInert(inert) {
  document.querySelector('.site').inert = inert;
}

export function openBag() {
  lastFocused = document.activeElement;
  const bag = $('bag');
  bag.hidden = false;
  requestAnimationFrame(() => bag.classList.add('is-open'));
  setPageInert(true);
  document.body.classList.add('has-open-bag');
  $('bagButton').setAttribute('aria-expanded', 'true');
  bag.querySelector('.bag__close').focus();
}

export function closeBag() {
  const bag = $('bag');
  bag.classList.remove('is-open');
  setPageInert(false);
  document.body.classList.remove('has-open-bag');
  $('bagButton').setAttribute('aria-expanded', 'false');
  bag.addEventListener('transitionend', () => {
    if (!bag.classList.contains('is-open')) bag.hidden = true;
  }, { once: true });
  // Fallback when transitions are disabled (prefers-reduced-motion)
  setTimeout(() => { if (!bag.classList.contains('is-open')) bag.hidden = true; }, 400);
  // Safari doesn't focus buttons on click, so fall back to the bag button.
  const returnTo = lastFocused && lastFocused !== document.body ? lastFocused : $('bagButton');
  returnTo.focus();
}

export function initBag(catalog) {
  shopUrl = catalog.shopUrl;
  restore();

  $('bagButton').addEventListener('click', openBag);
  document.querySelectorAll('[data-bag-close]').forEach(el => el.addEventListener('click', closeBag));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('bag').hidden) closeBag();
  });

  onLanguageChange(render);
  render();
}
