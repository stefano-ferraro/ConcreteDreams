# Concrete Dreams

Landing page for Concrete Dreams. Plain HTML, CSS and JavaScript: no build step, no dependencies.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Structure

```
index.html
css/main.css          styles
js/main.js            cart, size picker, scroll and image handling
assets/favicon.svg
images/hero/          hero.jpg (full-screen background, 1920×1080 or larger)
images/products/      <slug>-1.webp, <slug>-2.webp … (3:4 portrait, 1200×1600)
images/lookbook/      look-1.jpg (large portrait), look-2.jpg, look-3.jpg
```

## Photos

Put a file in the right folder with the exact name above and it shows up on its own.
If a file is missing, the page shows a styled text placeholder instead.
