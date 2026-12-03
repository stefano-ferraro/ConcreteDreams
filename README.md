# Concrete Dreams

Landing page for Concrete Dreams. Plain HTML, CSS and JavaScript: no build step, no dependencies.

## Run it locally

The page loads its products and translations with `fetch`, so it needs a local server (opening `index.html` directly won't work):

```sh
python3 -m http.server 8000
```

- Italian: http://localhost:8000/
- English: http://localhost:8000/?lang=en

## Structure

```
index.html
css/main.css            all styles
js/main.js              boot: translations → products → cart
js/i18n.js              IT/EN switch, text lookup, price formatting
js/products.js          product grid and product view
js/cart.js              shopping cart (saved in localStorage)
data/products.json      every product: names, prices, sizes, availability, photos
i18n/it.json, en.json   every piece of UI text
images/products/        product photos (see images/products/README.md)
images/lookbook/        look-1.jpg, look-2.jpg, look-3.jpg (section appears once one exists)
assets/logo.png         the script logo (header + hero); a plain wordmark shows until it exists
assets/hero.mp4         the chrome logo video for the hero (optional)
assets/favicon.svg
MIGRATION.md            plan for moving off the Shopify storefront
```

## Changing products

Edit `data/products.json`. Each product has:

- `slug`: used for the photo file names
- `name`, `category`, `description`: `{ "it": "…", "en": "…" }`
- `price` and `compareAtPrice`: numbers in EUR; a sale badge shows when `compareAtPrice` is higher
- `variants`: one per size (`"size": null` for one-size items), with `available` and `shopifyVariantId`
- `images`: photo paths
- Order matters: the first two products in the file get the big tiles

Each product also has its own link, e.g. `https://concretedreams.it/#grordt-tee` opens the T-shirt.

When every variant has its `shopifyVariantId`, the cart's checkout button sends the order straight to the Shopify checkout. Until then it points people to concretedreams.it.

## Newsletter

The "Prima degli altri" form posts to Shopify's own newsletter form at concretedreams.it, so subscribers land in Shopify's customer list with the `newsletter` tag, the same as on the current store. Test it once with a real address before launch: Shopify can show a captcha page for sign-ups coming from another site.

## Changing text

All interface text lives in `i18n/it.json` and `i18n/en.json`, under the same keys. The two are written separately, not translated word for word.
