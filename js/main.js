/* Concrete Dreams — boot: translations first, then products and the cart. */

import { initI18n } from './i18n.js';
import { loadCatalog, renderShop, showImageWhenReady } from './products.js';
import { initCart, addToCart, openCart } from './cart.js';

/* The logo file (assets/logo.png) replaces the plain wordmark once it exists. */
function revealLogos() {
  document.querySelectorAll('.logo').forEach(logo => {
    const img = logo.querySelector('.logo__image');
    showImageWhenReady(img, img.dataset.src, () => logo.classList.add('has-image'));
  });
}

/* The chrome logo video (assets/hero.mp4) takes over the hero once it exists.
   With reduced motion it stays paused, with controls, instead of autoplaying. */
function revealHeroVideo() {
  const video = document.querySelector('.hero__video');
  const source = video.querySelector('source');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  video.addEventListener('loadeddata', () => {
    video.hidden = false;
    document.querySelector('.hero').classList.add('has-video');
    if (reduceMotion) video.controls = true;
    else video.play().catch(() => { video.controls = true; });
  }, { once: true });

  source.src = source.dataset.src;
  video.load();
}

function revealStreetPhotos() {
  const section = document.getElementById('street');
  section.querySelectorAll('.street__photo').forEach(img => {
    showImageWhenReady(img, img.dataset.src, () => { section.hidden = false; });
  });
}

async function boot() {
  document.getElementById('year').textContent = new Date().getFullYear();
  revealLogos();
  revealHeroVideo();

  try {
    await initI18n();
  } catch (error) {
    console.error('[i18n]', error);
  }

  try {
    const catalog = await loadCatalog();
    initCart(catalog);
    renderShop({
      onAdd(slug, size) {
        addToCart(slug, size);
        openCart();
      },
    });
  } catch (error) {
    console.error('[catalog]', error);
    document.getElementById('shopError').hidden = false;
  }

  revealStreetPhotos();
  document.documentElement.classList.remove('is-loading');
}

boot();
