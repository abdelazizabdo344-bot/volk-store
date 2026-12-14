# VOLK — online store

Men's clothing store for Egypt. Arabic (RTL) and English (LTR), prices in EGP.
Next.js 15 (App Router) + PostgreSQL (Drizzle ORM). Store, checkout, order tracking and a protected admin panel.

The catalog starts **empty**. Products, photos, sizes, colours and stock are added from the admin panel.
Nothing is faked: a payment method, courier, WhatsApp button or newsletter only shows once it is really set up.

## Run it locally

Needs Node 20+ and PostgreSQL 14+.

```bash
npm install
cp .env.example .env          # fill DATABASE_URL, AUTH_SECRET, NEXT_PUBLIC_SITE_URL
npm run db:migrate            # create tables
npm run db:seed               # 3 categories, 27 governorates, default settings and policy pages
npm run admin:create -- --email you@example.com --name "Your name"   # asks for a password (12+ chars)
npm run build && npm start    # http://localhost:3000  (admin: /admin)
```

`npm run dev` runs the development server.
A second admin with fewer rights: `npm run admin:create -- --email x@example.com --name "Name" --role staff`
(staff can manage products and orders; settings and pages are owner-only).

## What the owner fills in before launch (admin → dashboard shows a checklist)

1. Products with real photos, prices, sizes, colours and stock. Each product has a size guide: pick the measurements, type the garment's numbers in cm per size, and optionally the model's height and size. Without numbers the size guide link stays hidden.
2. Shipping fee per governorate (a governorate with no fee is hidden at checkout) and the free-shipping threshold.
3. The official WhatsApp number (Settings). Until then the "Order via WhatsApp" button is hidden.
4. Hero image or video and editorial photos (Settings → Home).
5. Policy pages: every text in [brackets] needs real details (Pages).
6. Real logo files if the wordmark in `src/components/Logo.tsx` is replaced.

## Payments

- **Cash on delivery** works out of the box.
- **Cards and mobile wallets** go through Paymob (`src/server/payments/paymob.ts`). They cannot be switched on
  in the admin until the `PAYMOB_*` keys are set. In the Paymob dashboard set:
  - Transaction processed callback: `https://YOUR-DOMAIN/api/payments/paymob/webhook`
  - Transaction response callback: `https://YOUR-DOMAIN/api/payments/paymob/return`
  The adapter follows Paymob's Intention API and HMAC check but has **not been tested against a live Paymob account**.
  Place a real low-value test order after adding the keys.

## Discount codes and store credit

Admin → **الخصومات** (owner only).

- **Discount codes** (e.g. `LAUNCH10`): percent or fixed EGP, optional minimum order, total uses, one use per mobile
  number, start/end dates. Can be paused. One code per order, taken off the items (not shipping).
- **Store credit**: given or taken by the owner by hand, shown on the account page with its history, spent at checkout.
  Cancelling an order returns the credit spent on it and frees the code use.

## Share and earn (product links)

Admin → **شارك واكسب** (owner only). Spec: the "مواصفات نظام إحالة المنتج في VOLK" doc.

- A customer opens a product and taps **خد لينكك**. Guests sign up first and come back with the link ready.
  One link per customer per product: `/ar/product/<slug>?r=CODE`. No purchase needed to share.
- Opening a link stores it in the buyer's browser (`volk_r` cookie, last link wins). An order counts for the link only
  if that product is in the cart, the link was opened inside the **referral window**, the buyer isn't the link's
  owner (account or mobile), and that mobile number hasn't already counted on that link. Same address with another
  number is flagged. The buyer pays the normal price.
- An order **completes** when it is delivered, marked paid ("اتحصلت"), not returned, and the **return window** has
  passed since delivery. It then waits in the owner's review list; approving adds the credit and one step of progress.
- Product credit only counts toward that product: the owner of the link can tick it at checkout (one piece only).
  Reaching the target number of orders makes one piece a gift; the gift's shipping is paid by the customer (their
  governorate's fee, shown on the product page) or by the brand, per product. Spending credit or taking a gift starts
  the count again. Cancelling gives it back; a returned gift doesn't give the count back.
- **Every number is the owner's** (cost, packaging, shipping, returns, payment fee, credit per order, orders for the
  gift, windows, cap). Nothing has a default. A program can't be switched on until all are filled and the built-in
  calculator agrees: credit per order < net per order, orders for the gift ≥ what covers it, credit × orders ≤ price
  and ≤ the cap.
- **Cash-out** (off by default): the owner can let customers cash out the credit on a link to a mobile wallet or
  InstaPay, with an optional minimum. The request takes the whole credit on that link and starts the count again;
  the owner sends the money by hand, then marks it sent (with the transfer number) or rejects it (credit and count
  come back). Nothing is sent automatically.
- Notifications are manual for now: the review list has a ready WhatsApp message (free `wa.me` link).
- Old account-wide friend codes (`VK…`) from the previous version no longer give a discount.

All amounts are worked out on the server; the browser only sends the code.

## Shipping

Manual for now: in the order page pick the courier and type the tracking number; the customer sees it on
the tracking page (with a tracking link for couriers listed in `src/server/shipping/index.ts`).
Statuses: under review → confirmed → preparing → shipped → delivered, or cancelled (cancel returns stock).

## Images

Uploads are converted to WebP (max 1800px) and saved in `UPLOAD_DIR` (default `./storage/uploads`),
served at `/uploads/...`. This needs a persistent disk (VPS / Docker volume). On a host without one
(e.g. Vercel) add an S3-compatible driver in `src/server/storage.ts`. Back up this folder with the database.

## Hosting notes

- Put the app behind a reverse proxy (Nginx/Caddy) that sets `X-Real-IP`; rate limits use it.
- Rate limits are in memory (one server). Several servers would need a shared store.
- Use HTTPS; session cookies are `Secure` in production.
- Daily database backups.

## Test data

```bash
npm run test-data:add             # 4 products named "TEST ...", saved as drafts (add --active to show them)
npm run test-data:clear           # removes all test products, their photos and any order that contains them
```

## Tests

End-to-end HTTP test against a running server (creates and cleans up its own data, uses an admin account you give it):

```bash
QA_ADMIN_EMAIL=... QA_ADMIN_PASSWORD=... npm test        # BASE_URL defaults to http://localhost:3000
```

Covers: Arabic/English pages, admin protection and login, adding a product with a photo, search and filters,
shipping fees, server-side totals, phone validation, sold-out sizes, 5 buyers racing for 3 pieces (no overselling),
order numbers, order tracking, cancel restoring stock, payment webhook signature check, customer accounts,
store credit, discount codes, and share-and-earn: calculator checks, link attribution rules (own link, repeat number,
same address, window, paused link), review after the return window, spending credit, gifts, cancel and return reversals,
cash-out to wallet/InstaPay (off by default, minimum, bad numbers, reject gives back, mark sent).

## Later (structure is ready)

Product reviews tied to delivered orders (`reviews` table), newsletter sending service, courier APIs,
social links (Settings → Store).
