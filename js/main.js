/* Concrete Dreams — boot: translations first, then products and the bag. */

import { initI18n } from './i18n.js';
import { loadCatalog, renderStorefront, showPhotoWhenReady } from './products.js';
import { initBag, addToBag } from './bag.js';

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
    initBag(catalog);
    renderStorefront({ onAdd: addToBag });
  } catch (error) {
    console.error('[catalog]', error);
    document.getElementById('wallError').hidden = false;
  }

  revealStreetPhotos();
  document.documentElement.classList.remove('is-loading');
}

boot();
