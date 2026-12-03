/* Builds the hero poster and the product wall from data/products.json. */

import { t, localized, formatPrice, onLanguageChange } from './i18n.js';

let catalog = null;
const posters = [];

export async function loadCatalog() {
  const response = await fetch('data/products.json');
  if (!response.ok) throw new Error('Could not load data/products.json');
  catalog = await response.json();
  return catalog;
}

export function findProduct(slug) {
  return catalog?.products.find(product => product.slug === slug);
}

export function isOnSale(product) {
  return product.compareAtPrice != null && product.compareAtPrice > product.price;
}

/** Shows the photo when the file exists; otherwise the placeholder stays. */
export function showPhotoWhenReady(img, src, onLoad) {
  img.addEventListener('load', () => {
    img.classList.add('is-loaded');
    onLoad?.();
  }, { once: true });
  img.src = src;
}

function sizeLabel(variant) {
  return variant.size ?? t('product.oneSize');
}

function buildSizeOptions(article, product) {
  const container = article.querySelector('.sizes__options');
  const hasSizes = product.variants.some(variant => variant.size);

  if (!hasSizes) {
    article.querySelector('.sizes').classList.add('sizes--single');
    return;
  }

  product.variants.forEach(variant => {
    const label = document.createElement('label');
    label.className = 'size';

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = `size-${product.slug}`;
    input.value = variant.size;
    input.disabled = !variant.available;

    const text = document.createElement('span');
    text.textContent = variant.size;

    label.append(input, text);
    container.append(label);
  });
}

function fillPosterText(article, product) {
  const name = localized(product.name);
  const onSale = isOnSale(product);
  const hasSizes = product.variants.some(variant => variant.size);
  const soldOut = product.variants.every(variant => !variant.available);

  article.querySelector('.poster__name').textContent = name;
  article.querySelector('.poster__category').textContent = localized(product.category);
  article.querySelector('.poster__description').textContent = localized(product.description);
  article.querySelector('.poster__placeholder-name').textContent = name;
  article.querySelector('.poster__placeholder-note').textContent = t('product.photoSoon');
  article.querySelector('.poster__photo').alt = name;

  const badge = article.querySelector('.poster__badge');
  badge.textContent = soldOut ? t('product.soldOut') : t('product.sale');
  badge.hidden = !soldOut && !onSale;

  article.querySelector('.poster__price-was').hidden = !onSale;
  if (onSale) {
    article.querySelector('.poster__price-was-label').textContent = t('product.was');
    article.querySelector('.poster__price-was-value').textContent = formatPrice(product.compareAtPrice);
  }
  article.querySelector('.poster__price-now-label').textContent = onSale ? t('product.now') : '';
  article.querySelector('.poster__price-now-value').textContent = formatPrice(product.price);

  article.querySelector('.sizes__legend').textContent = hasSizes ? t('product.size') : t('product.oneSize');

  const addButton = article.querySelector('.poster__add');
  addButton.textContent = soldOut ? t('product.soldOut') : t('product.add');
  addButton.disabled = soldOut;
  article.querySelector('.poster__error').textContent = '';
}

function buildPoster(product, index, onAdd) {
  const template = document.getElementById('posterTemplate');
  const article = template.content.firstElementChild.cloneNode(true);

  article.id = `poster-${product.slug}`;
  article.querySelector('.poster__number').textContent = String(index + 1).padStart(2, '0');

  const photo = article.querySelector('.poster__photo');
  if (product.images?.[0]) {
    showPhotoWhenReady(photo, product.images[0], () => article.classList.add('has-photo'));
  }

  buildSizeOptions(article, product);
  fillPosterText(article, product);

  const form = article.querySelector('.poster__form');
  const error = article.querySelector('.poster__error');
  const addButton = article.querySelector('.poster__add');

  form.addEventListener('change', () => { error.textContent = ''; });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const hasSizes = product.variants.some(variant => variant.size);
    const chosen = form.querySelector('input[type="radio"]:checked')?.value ?? null;

    if (hasSizes && !chosen) {
      error.textContent = t('product.pickSize');
      form.querySelector('input[type="radio"]:not(:disabled)')?.focus();
      return;
    }

    onAdd(product.slug, chosen);
    addButton.textContent = t('product.added');
    addButton.classList.add('is-done');
    setTimeout(() => {
      addButton.textContent = t('product.add');
      addButton.classList.remove('is-done');
    }, 1400);
  });

  return article;
}

function fillHeroPoster(product) {
  const link = document.getElementById('heroPoster');
  if (!link || !product) return;

  link.href = `#poster-${product.slug}`;
  link.querySelector('.hero__poster-name').textContent = localized(product.name);
  link.querySelector('.hero__poster-price').textContent = formatPrice(product.price);
  link.querySelector('.hero__poster-photo').alt = localized(product.name);
}

export function renderStorefront({ onAdd }) {
  const grid = document.getElementById('wallGrid');
  const featured = catalog.products.find(product => product.featured) ?? catalog.products[0];

  catalog.products.forEach((product, index) => {
    const article = buildPoster(product, index, onAdd);
    posters.push({ article, product });
    grid.append(article);
  });

  const heroPoster = document.getElementById('heroPoster');
  if (featured?.images?.[0]) {
    showPhotoWhenReady(heroPoster.querySelector('.hero__poster-photo'), featured.images[0], () => {
      heroPoster.hidden = false;
    });
  }
  fillHeroPoster(featured);

  onLanguageChange(() => {
    posters.forEach(({ article, product }) => fillPosterText(article, product));
    fillHeroPoster(featured);
  });
}
