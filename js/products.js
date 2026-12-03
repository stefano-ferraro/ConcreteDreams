/* The product grid and the product view, both built from data/products.json.
   A product opens from its tile or straight from a link such as /#grordt-tee. */

import { t, localized, formatPrice, onLanguageChange } from './i18n.js';

let catalog = null;
let openSlug = null;
const tiles = [];

export async function loadCatalog() {
  const response = await fetch('data/products.json');
  if (!response.ok) throw new Error('Could not load data/products.json');
  catalog = await response.json();
  return catalog;
}

export function findProduct(slug) {
  return catalog?.products.find(product => product.slug === slug);
}

const isOnSale = product => product.compareAtPrice != null && product.compareAtPrice > product.price;
const hasSizes = product => product.variants.some(variant => variant.size);
const isSoldOut = product => product.variants.every(variant => !variant.available);

/** Shows the image once the file exists; until then the placeholder stays. */
export function showImageWhenReady(img, src, onLoad) {
  if (!src) return;
  img.addEventListener('load', () => {
    img.classList.add('is-loaded');
    onLoad?.();
  }, { once: true });
  img.src = src;
}

/** Fills a .price element: old price struck through when on sale. */
function fillPrice(el, product) {
  el.replaceChildren();
  if (isSoldOut(product)) {
    el.textContent = t('product.soldOut');
    return;
  }
  if (isOnSale(product)) {
    const was = document.createElement('s');
    was.className = 'price__was';
    was.setAttribute('aria-label', `${t('product.was')} ${formatPrice(product.compareAtPrice)}`);
    was.textContent = formatPrice(product.compareAtPrice);
    el.append(was, ' ');
  }
  const now = document.createElement('span');
  now.className = 'price__now';
  if (isOnSale(product)) now.setAttribute('aria-label', `${t('product.now')} ${formatPrice(product.price)}`);
  now.textContent = formatPrice(product.price);
  el.append(now);
}

/* ── Grid ─────────────────────────────────────────────── */

function fillTile(tile, product) {
  const name = localized(product.name);
  tile.querySelector('.tile__name').textContent = name;
  tile.querySelector('.tile__photo').alt = name;
  tile.querySelector('.tile__placeholder').textContent = t('product.photoSoon');
  fillPrice(tile.querySelector('.tile__price'), product);
}

function buildTile(product) {
  const tile = document.getElementById('tileTemplate').content.firstElementChild.cloneNode(true);
  tile.querySelector('.tile__link').href = `#${product.slug}`;
  showImageWhenReady(tile.querySelector('.tile__photo'), product.images?.[0], () => tile.classList.add('has-photo'));
  fillTile(tile, product);
  return tile;
}

/* ── Product view ─────────────────────────────────────── */

const view = () => document.getElementById('productView');

function buildSizeOptions(product) {
  const container = view().querySelector('.sizes__options');
  container.replaceChildren(...product.variants.filter(variant => variant.size).map(variant => {
    const label = document.createElement('label');
    label.className = 'size';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'size';
    input.value = variant.size;
    input.disabled = !variant.available;
    const text = document.createElement('span');
    text.textContent = variant.size;
    label.append(input, text);
    return label;
  }));
  view().querySelector('.sizes').classList.toggle('sizes--single', !hasSizes(product));
}

function fillViewText(product) {
  const dialog = view();
  const name = localized(product.name);
  dialog.querySelector('.product-view__name').textContent = name;
  dialog.querySelector('.product-view__description').textContent = localized(product.description);
  dialog.querySelector('.product-view__photo').alt = name;
  dialog.querySelector('.sizes__legend').textContent = hasSizes(product) ? t('product.size') : t('product.oneSize');
  fillPrice(dialog.querySelector('.product-view__price'), product);

  const add = dialog.querySelector('.product-view__add');
  add.textContent = isSoldOut(product) ? t('product.soldOut') : t('product.add');
  add.disabled = isSoldOut(product);
}

function openProduct(slug) {
  const product = findProduct(slug);
  if (!product) return;
  const dialog = view();
  openSlug = slug;

  const photo = dialog.querySelector('.product-view__photo');
  dialog.classList.remove('has-photo');
  photo.classList.remove('is-loaded');
  photo.removeAttribute('src');
  showImageWhenReady(photo, product.images?.[0], () => dialog.classList.add('has-photo'));

  buildSizeOptions(product);
  fillViewText(product);
  dialog.querySelector('.product-view__error').textContent = '';
  if (!dialog.open) dialog.showModal();
}

function clearHash() {
  history.replaceState(null, '', location.pathname + location.search);
}

function closeProduct() {
  if (view().open) view().close();
}

function syncWithHash() {
  const slug = decodeURIComponent(location.hash.slice(1));
  if (findProduct(slug)) openProduct(slug);
  else closeProduct();
}

function initProductView(onAdd) {
  const dialog = view();
  const form = dialog.querySelector('.product-view__form');
  const error = dialog.querySelector('.product-view__error');

  dialog.querySelector('[data-product-close]').addEventListener('click', closeProduct);
  // A click on the backdrop lands on the <dialog> itself
  dialog.addEventListener('click', event => { if (event.target === dialog) closeProduct(); });
  dialog.addEventListener('close', () => {
    openSlug = null;
    if (findProduct(location.hash.slice(1))) clearHash();
  });

  form.addEventListener('change', () => { error.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const product = findProduct(openSlug);
    const size = form.querySelector('input[name="size"]:checked')?.value ?? null;
    if (hasSizes(product) && !size) {
      error.textContent = t('product.pickSize');
      form.querySelector('input[name="size"]:not(:disabled)')?.focus();
      return;
    }
    closeProduct();
    onAdd(product.slug, size);
  });

  window.addEventListener('hashchange', syncWithHash);
}

/* ── Boot ─────────────────────────────────────────────── */

export function renderShop({ onAdd }) {
  const grid = document.getElementById('shopGrid');
  catalog.products.forEach(product => {
    const tile = buildTile(product);
    tiles.push({ tile, product });
    grid.append(tile);
  });

  initProductView(onAdd);
  syncWithHash();

  onLanguageChange(() => {
    tiles.forEach(({ tile, product }) => fillTile(tile, product));
    if (openSlug) fillViewText(findProduct(openSlug));
  });
}
