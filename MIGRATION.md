# Moving concretedreams.it off the Shopify storefront

A step-by-step plan for Stefano and Ivan. Nothing here has been done yet: no change has been made on Shopify or on the domain.

Prices were checked on the official pricing pages on 3 December 2026. Check them again before you sign up for anything.

---

## 0. The decision in one paragraph

**Recommended: keep Shopify as the back office, put this site in front of it.**

- Shopify keeps doing what it already does well: products, stock, payments, checkout, order emails, invoices and returns.
- This site becomes the shop window people land on.
- Shopify moves to `shop.concretedreams.it`, where only the checkout and the legal pages live.

It's the smallest change that works. No product data moves, no payment provider changes, and the bag on the new site already knows how to hand an order to Shopify's checkout (see §2).

---

## 1. Ways to actually sell

| Option | How it works | Monthly cost | Per-order cost (EU card) | Good | Bad |
|---|---|---|---|---|---|
| **A. Shopify as backend + cart permalinks** *(recommended start)* | Bag on this site → "Checkout" opens Shopify checkout with the items already in. Already built. | Basic: **€19/month** billed yearly, **€27/month** billed monthly | Shopify Payments **1.9% + €0.25** | Zero new code. Stock, orders, emails and refunds stay as they are. Works with Shop Pay, Apple Pay and PayPal. | Checkout page looks like Shopify, not like this site. You still pay for a Shopify plan. |
| **B. Shopify + Buy Button / Storefront API** | Same backend, but cart and live stock come from Shopify's API in the browser. | Same plan as A | Same as A | Live availability (sold-out sizes update by themselves). Checkout still Shopify. | Needs a public Storefront API token and more JavaScript. Worth it once there are more products or frequent sell-outs. |
| **C. Stripe Payment Links** | One Stripe link per product/size; no Shopify. | **€0** (no monthly fee) | **1.5% + €0.25** standard EEA cards; 2.8% + €0.25 premium EEA cards; 2.5% + €0.25 UK; 3.15% + €0.25 international | Cheapest. Payment Links are included at no extra cost. | No real cart (one product per payment). No stock tracking. You handle order emails, shipping labels and returns yourself. |
| **D. Snipcart + Stripe** | Snipcart adds a cart/checkout overlay to this site; payment through Stripe. | **$20/month** when sales are under $1,000/month, otherwise **2%** of sales (billed in USD) | Snipcart fee + Stripe 1.5% + €0.25 | Checkout stays on your domain. Inventory and order emails included. | Stock and orders have to move out of Shopify into Snipcart. USD billing. Another account to look after. |

**Rough monthly cost for €1,000 of sales (25 orders of €40):**
- A/B: €19 + €19 (1.9%) + €6.25 (25 × €0.25) ≈ **€44**
- C: €15 (1.5%) + €6.25 ≈ **€21**, plus your time on manual order handling
- D: ≈ $20 (about €18) + €21 ≈ **€39**

These are estimates with standard EU cards; premium and non-EU cards cost more.

**Notes**
- Shopify's Starter plan is **no longer available to new stores**. If the current store is already on Starter, check in *Settings → Plan* whether it can stay there. Starter has no product collections, only one theme and limited pages, so plan on Basic.
- Without Shopify Payments, Shopify adds a **2%** fee on Basic on top of the payment provider's fee. Keep Shopify Payments.

---

## 2. Linking existing products to the new site

Every product in `data/products.json` already has empty `shopify.productId`, `shopify.handle` and `variants[].shopifyVariantId` fields. Once all variant IDs are filled in, the bag's "Checkout" button sends people to:

```
https://<shop domain>/cart/<variantId>:<qty>,<variantId>:<qty>
```

This is Shopify's *cart permalink*. It opens checkout with the items and quantities already filled in.

**Getting the IDs (10 minutes):**
1. In a normal browser, open `https://concretedreams.it/products.json`. Automated tools get blocked, a browser doesn't.
2. For each product, copy:
   - `id` → `shopify.productId`;
   - `handle` → `shopify.handle`;
   - each variant's `id` → `shopifyVariantId`, matched by size (`option1`).

   Alternative: in the admin, open the product and click the variant; the ID is the last number in the URL.
   Note: the CSV export from *Products → Export* does **not** include IDs.
3. Set `shopUrl` at the top of `data/products.json`:
   - leave `https://concretedreams.it` while the old store is still on the main domain;
   - change it to `https://shop.concretedreams.it` after step 4.4.
4. Test one order end to end, using a 100% discount code or Shopify's test mode.

**Stock:**
- Shopify stays the source of truth.
- With option A, `available` in `products.json` is updated by hand when a size sells out. Checkout itself never oversells, because Shopify blocks it.
- With option B, availability comes live from the Storefront API and the `available` fields can go.

**Prices:** whoever changes a price in Shopify must also change `price` / `compareAtPrice` in `products.json`. Checkout always charges the Shopify price. If they differ, the customer sees one price on the site and another at checkout. Option B removes that risk.

---

## 3. Hosting

| | GitHub Pages | Netlify | Vercel |
|---|---|---|---|
| Free plan allows a shop? | **No.** GitHub's docs say Pages is not to be used to run an online business or e-commerce site. | Free plan: "$0 forever", custom domains with SSL. Credit-based limits (300 credits/month). Commercial use isn't spelled out on the pricing page, so check the terms. | **No.** Hobby plan is personal, non-commercial use only; Pro is paid. |
| Redirect rules | No server-side redirects | `_redirects` file, 301s | `vercel.json` |
| Verdict | ✗ | **Recommended** | Only on a paid plan |

Cloudflare Pages is a reasonable fallback with the same set-up. Check its terms too.

**Netlify set-up:**
1. Connect the GitHub repo `stefano-ferraro/ConcreteDreams`, branch `main`, with no build command and publish directory `/`.
2. Every push to `main` deploys. Other branches get preview URLs, useful for checking with Ivan before merging.

---

## 4. Moving the domain with no downtime

The trick is to never point the domain at something that isn't ready yet.

1. **Find out where `concretedreams.it` is registered.** In Shopify, look at *Settings → Domains*. If it was bought through Shopify, DNS is managed there. Otherwise it's at the registrar (Aruba, Register.it, …).
2. **48 hours before**, lower the TTL of the domain's records to 300 seconds (5 minutes), so later changes spread fast.
3. **Deploy** the site to Netlify and test it on its `*.netlify.app` address, in both languages, with a full test order.
4. **Move Shopify to a subdomain first:**
   1. In DNS, add `shop` CNAME → `shops.myshopify.com`.
   2. In Shopify, add `shop.concretedreams.it` as a domain and wait for its SSL certificate.
   3. Set it as the **primary** domain in Shopify. Shopify now redirects its own pages to `shop.`, and nothing breaks.
   4. Update `shopUrl` in `products.json` and the legal links in the footer to `shop.concretedreams.it`, then push.
5. **Point the main domain at Netlify:**
   1. In Netlify, add `concretedreams.it` and `www.concretedreams.it` as custom domains.
   2. Change the apex `A` record and the `www` CNAME to the values Netlify shows.
   3. Remove the old Shopify records for the apex/`www`, but keep `shop`.
6. **Check HTTPS** on all three names (`concretedreams.it`, `www.`, `shop.`) and run a test order.
7. **Raise TTL back** to 3600 or more a few days later.

Email: if you receive mail at `@concretedreams.it`, **don't touch the MX/TXT records** while editing DNS.

---

## 5. Redirects from old Shopify URLs

Old links on Instagram, Google and in customers' emails point at Shopify paths on the main domain. Add a `_redirects` file to the repo, using the real handles from step 2:

```
# Products → their product view (real handles from the store)
/products/senza-titolo-12ago_18-40      /#paisley-rebellion-bomber       301
/products/grordt-t-shirt                /#grordt-tee                     301
/products/senza-titolo-8giu_06-09-17    /#camo-dreamer-hat               301
/products/dreamer-hat-money-slave       /#dreamer-hat-money-on-my-mind   301
/products/camo-pink-dreamer-hat         /#dreamer-hat-camo-pink          301
/products/bundle-dreamer-hats           /#dreamer-hats-bundle            301
/products/*        /#shop                                         301
/collections/*     /#shop                                         301

# These stay on Shopify
/cart/*            https://shop.concretedreams.it/cart/:splat     301
/policies/*        https://shop.concretedreams.it/policies/:splat 301
/pages/*           https://shop.concretedreams.it/pages/:splat    301
/account/*         https://shop.concretedreams.it/account/:splat  301
/checkouts/*       https://shop.concretedreams.it/checkouts/:splat 301
```

These are the real handles as of 3 December 2026. If a handle changes in Shopify, update it here and in `data/products.json`.

---

## 6. SEO in both languages

Already in the page:
- `hreflang` for `it`, `en` and `x-default`;
- canonical URL;
- `<html lang>`, title and description switching per language;
- Italian text in the HTML for crawlers that don't run JavaScript.

Still to do:
- [ ] `sitemap.xml` listing `https://concretedreams.it/` and `https://concretedreams.it/?lang=en`, each with both `hreflang` alternates; plus `robots.txt` pointing at it.
- [ ] Google Search Console: verify the domain (DNS TXT record) and submit the sitemap. Watch the *Pages* report for 404s in the two weeks after the switch.
- [ ] Open Graph image: a proper 1200×630 crop, not the product photo.
- [ ] Optional, later: separate `/en/` pages generated at build time. Better for English SEO than `?lang=en`, but it needs a build step.

---

## 7. Legal pages, payments, order emails

**Legal pages (IT + EN).** Keep using Shopify's policy pages on `shop.concretedreams.it/policies/…`. Shopify serves them in both languages if the store has English enabled and translated (*Settings → Languages*, plus the free *Translate & Adapt* app).

Have someone qualified (accountant or consultant) check the following; this list is a reminder, not legal advice:
- [ ] **Privacy policy** (GDPR), plus a **cookie banner** if you add analytics or pixels. The site has none right now, only `localStorage` for language and bag.
- [ ] **Returns / withdrawal**: 14-day right of withdrawal for EU consumers (*diritto di recesso*, Codice del Consumo).
- [ ] **Shipping policy**: countries, costs and times.
- [ ] **Terms of sale**.
- [ ] Company details in the site footer: name, address, **P.IVA**, contact email. Italian business websites must show the P.IVA. Add it to `i18n/*.json` and the footer once you have it.

**Payments.** Nothing changes: Shopify Payments, PayPal, Apple Pay and Shop Pay all stay in Shopify's checkout.

**Order emails.** These stay Shopify's notifications (*Settings → Notifications*). Check that:
- [ ] they are translated into English for English customers;
- [ ] links in them point to `shop.concretedreams.it` or the new home page;
- [ ] the sender address is on your domain, which needs the DNS records Shopify asks for.

---

## 8. Final checklist

**Before the switch**
- [ ] Current Shopify plan checked; Shopify Payments active
- [x] Variant IDs, product IDs and handles filled in `data/products.json` (3 Dec 2026)
- [ ] Prices and sizes in `products.json` match Shopify exactly
- [ ] All product photos in `images/products/` (see its README)
- [ ] English store language enabled and translated in Shopify, including policies and emails
- [ ] Legal pages reviewed; P.IVA and company details in the footer
- [ ] `_redirects`, `sitemap.xml` and `robots.txt` added to the repo
- [ ] Site live on Netlify's `*.netlify.app` address; both languages checked on phone and desktop
- [ ] Test order through the bag → Shopify checkout → confirmation email (then refund it)
- [ ] DNS TTL lowered to 300 at least 48 hours before
- [ ] Note of the current DNS records (screenshot) so you can roll back

**Switch day**
- [ ] `shop.concretedreams.it` CNAME added, SSL active, set as primary in Shopify
- [ ] `shopUrl`, footer links and the newsletter form's `action` in `index.html` updated to `shop.`, pushed
- [ ] Apex and `www` pointed at Netlify; HTTPS active on all three hostnames
- [ ] Old product URLs open the right product
- [ ] One real order placed and refunded

**After**
- [ ] Search Console: sitemap submitted, 404s watched for two weeks
- [ ] TTL raised back
- [ ] Instagram bio and link-in-bio updated
- [ ] Decide whether option B (live stock via the Storefront API) is worth it

**Rollback:** if something goes wrong on switch day, put back the old apex/`www` records from the screenshot and set the main domain as primary in Shopify again. With TTL at 300, it's back within minutes.
