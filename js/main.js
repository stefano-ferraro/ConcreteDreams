/* Concrete Dreams — boot: translations first, then products and the cart. */

import { initI18n } from './i18n.js';
import { loadCatalog, renderStorefront, showPhotoWhenReady } from './products.js';
import { initCart, addToCart } from './cart.js';

function revealStreetPhotos() {
  const section = document.getElementById('street');
  section.querySelectorAll('.street__photo').forEach(img => {
    showPhotoWhenReady(img, img.dataset.src, () => { section.hidden = false; });
  });
}

async function boot() {
  document.getElementById('year').textContent = new Date().getFullYear();

  try {
    await initI18n();
  } catch (error) {
    console.error('[i18n]', error);
  }

  try {
    const catalog = await loadCatalog();
    initCart(catalog);
    renderStorefront({ onAdd: addToCart });
  } catch (error) {
    console.error('[catalog]', error);
    document.getElementById('wallError').hidden = false;
  }

  revealStreetPhotos();
  document.documentElement.classList.remove('is-loading');
}

boot();
