/**
 * End-to-end smoke test over HTTP against a running store (npm run build && npm start).
 * Uses TEST data only and cleans up after itself.
 *   BASE_URL=http://localhost:3000 QA_ADMIN_EMAIL=... QA_ADMIN_PASSWORD=... npx tsx tests/http-smoke.ts
 */
import "dotenv/config";
import { eq, like } from "drizzle-orm";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { db, pool, schema } from "../scripts/db";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const results: [boolean, string, string?][] = [];
const ok = (cond: unknown, name: string, info?: string) => results.push([!!cond, name, cond ? undefined : info]);
let ipN = 0;
const ip = () => `10.0.${Math.floor(++ipN / 250)}.${ipN % 250}`;

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
/** Hidden inputs of the first form on the page that has a field called `marker`. */
function formHidden(html: string, marker: string) {
  const forms = html.split("<form").slice(1).map((f) => f.split("</form>")[0]);
  const f = forms.find((x) => x.includes(`name="${marker}"`));
  if (!f) throw new Error("form not found");
  const out: [string, string][] = [];
  for (const m of f.matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?\/>/g)) out.push([decode(m[1]), decode(m[2] ?? "")]);
  return out;
}
async function get(path: string, cookie = "") {
  const r = await fetch(BASE + path, { headers: { cookie, "x-real-ip": ip() }, redirect: "manual" });
  return { status: r.status, html: await r.text(), location: r.headers.get("location"), r };
}
async function submit(path: string, fields: Record<string, string | Blob>, opts: { cookie?: string; marker?: string; files?: [string, Blob, string][] } = {}) {
  const page = await get(path, opts.cookie);
  const fd = new FormData();
  for (const [k, v] of formHidden(page.html, opts.marker ?? Object.keys(fields)[0])) if (!(k in fields)) fd.append(k, v);
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  for (const [k, b, name] of opts.files ?? []) fd.append(k, b, name);
  const r = await fetch(BASE + path, { method: "POST", body: fd, headers: { cookie: opts.cookie ?? "", "x-real-ip": ip() }, redirect: "manual" });
  return { status: r.status, html: await r.text(), location: r.headers.get("location"), setCookie: r.headers.get("set-cookie") ?? "" };
}
const json = (path: string, body?: unknown, cookie = "") =>
  fetch(BASE + path, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", "x-real-ip": ip(), cookie }, body: body ? JSON.stringify(body) : undefined }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));

async function main() {
  // 1. Empty store
  let p = await get("/ar");
  ok(p.html.includes('<html lang="ar" dir="rtl"'), "Arabic home is RTL");
  ok(p.html.includes("أول دروب جاي في الطريق"), "empty catalog shows 'first drop' message, no fake products");
  p = await get("/en");
  ok(p.html.includes('<html lang="en" dir="ltr"'), "English home is LTR");
  p = await get("/ar/shop");
  ok(p.status === 200, "shop page loads with empty catalog");
  for (const path of ["/ar/about", "/en/faq", "/ar/shipping-policy", "/ar/returns", "/en/privacy", "/ar/terms", "/ar/contact", "/ar/track", "/ar/account", "/ar/wishlist", "/ar/cart", "/sitemap.xml"]) {
    const r = await get(path);
    ok(r.status === 200, `page ${path} loads`, String(r.status));
  }
  ok((await get("/ar/no-such-page")).status === 404, "unknown page returns 404");
  p = await get("/ar/checkout");
  ok(!p.html.includes("القاهرة"), "checkout offers no governorate before its shipping fee is set");

  // 2. Admin protection + login
  ok((await get("/admin")).location?.endsWith("/admin/login"), "admin redirects to login when signed out");
  ok((await get("/admin/products/new")).location?.endsWith("/admin/login"), "admin product editor is protected");
  let res = await submit("/admin/login", { email: process.env.QA_ADMIN_EMAIL!, password: "wrong-password" });
  ok(!res.setCookie.includes("volk_admin=") && res.html.includes("غلط"), "wrong admin password is refused");
  res = await submit("/admin/login", { email: process.env.QA_ADMIN_EMAIL!, password: process.env.QA_ADMIN_PASSWORD! });
  const adminCookie = (res.setCookie.match(/volk_admin=[^;]+/) ?? [""])[0];
  ok(adminCookie && res.location === "/admin", "admin can sign in", `${res.status} ${res.location}`);
  ok((await get("/admin", adminCookie)).html.includes("قبل الإطلاق"), "dashboard shows the launch checklist");

  // 3. Create a TEST product through the real admin form (with an uploaded photo)
  const photo = await sharp({ create: { width: 600, height: 800, channels: 3, background: "#444" } }).jpeg().toBuffer();
  const variants = [
    { size: "S", colorKey: "black", colorNameAr: "أسود", colorNameEn: "Black", colorHex: "#111111", sku: "", stock: 3 },
    { size: "M", colorKey: "black", colorNameAr: "أسود", colorNameEn: "Black", colorHex: "#111111", sku: "", stock: 0 },
  ];
  const cats = await db.select().from(schema.categories);
  res = await submit(
    "/admin/products/new",
    { nameAr: "QA تيشيرت اختبار", nameEn: "QA Test Tee", slug: "qa-test-tee", categoryId: String(cats[0].id), price: "500", compareAtPrice: "", descriptionAr: "اختبار", descriptionEn: "test", materialsAr: "", materialsEn: "", status: "active", variants: JSON.stringify(variants), imageMeta: "[]", newKind: "product", newColor: "black" },
    { cookie: adminCookie, files: [["newImages", new Blob([new Uint8Array(photo)], { type: "image/jpeg" }), "qa.jpg"]] },
  );
  ok(res.location?.startsWith("/admin/products/"), "admin form creates a product", `${res.status} ${res.location} ${res.html.slice(0, 300)}`);
  const prod = await db.query.products.findFirst({ where: eq(schema.products.slug, "qa-test-tee"), with: { images: true, variants: true } });
  ok(prod && prod.images.length === 1 && prod.variants.length === 2, "product saved with its photo and 2 variants");
  if (!prod) throw new Error("cannot continue without product");
  await db.update(schema.products).set({ isTest: true }).where(eq(schema.products.id, prod.id));
  ok((await fetch(BASE + prod.images[0].url)).headers.get("content-type") === "image/webp", "uploaded photo is converted to WebP and served");
  ok((await get("/uploads/products/..%2F..%2F.env")).status === 404, "uploads route refuses path tricks");

  // 4. Storefront sees it
  p = await get("/ar/product/qa-test-tee");
  ok(p.status === 200 && p.html.includes("QA تيشيرت اختبار"), "product page shows the new product");
  ok(p.html.includes('"availability":"https://schema.org/InStock"'), "product page has Product structured data");
  ok(!p.html.includes("wa.me"), "no WhatsApp order button while the brand number is not set");
  const search = await json("/api/search?q=QA&locale=ar");
  ok(search.body?.items?.some((i: { slug: string }) => i.slug === "qa-test-tee"), "instant search finds the product");
  p = await get("/ar/shop?size=M&stock=1");
  ok(!p.html.includes("QA تيشيرت اختبار"), "filter 'size M, in stock' hides it (M is sold out)");
  p = await get("/ar/shop?size=S&stock=1");
  ok(p.html.includes("QA تيشيرت اختبار"), "filter 'size S, in stock' shows it");
  ok((await json(`/api/products?ids=${prod.id}`)).body?.items?.length === 1, "wishlist API returns saved product");

  // 5. Shipping fee via admin settings, payments not connected
  const cairo = (await db.query.shippingZones.findFirst({ where: eq(schema.shippingZones.code, "CAI") })) ?? (await db.query.shippingZones.findFirst());
  const zones = await db.select().from(schema.shippingZones);
  const shipFields: Record<string, string> = { freeShippingOver: "" };
  for (const z of zones) {
    shipFields[`fee_${z.id}`] = z.id === cairo!.id ? "60" : "";
    shipFields[`active_${z.id}`] = "on";
  }
  res = await submit("/admin/settings", shipFields, { cookie: adminCookie, marker: "freeShippingOver" });
  const cairoAfter = await db.query.shippingZones.findFirst({ where: eq(schema.shippingZones.id, cairo!.id) });
  ok(cairoAfter?.fee === 60, "admin sets a governorate shipping fee", `${res.status}`);
  res = await submit("/admin/settings", { cod: "on", card: "on" }, { cookie: adminCookie, marker: "wallet" });
  ok(res.html.includes("مش متوصل") || res.html.includes("مينفعش"), "cards cannot be switched on without Paymob keys");
  p = await get("/ar/checkout");
  ok(p.html.includes('\\"methods\\":[\\"cod\\"]'), "checkout offers only cash on delivery");
  ok(p.html.includes("القاهرة"), "checkout offers the governorate once it has a fee");

  const q = await json("/api/cart/quote", { items: [{ variantId: prod.variants.find((v) => v.size === "S")!.id, quantity: 2 }], zoneId: cairo!.id });
  ok(q.body?.subtotal === 1000 && q.body?.shippingFee === 60 && q.body?.total === 1060, "cart totals come from the server (2 × 500 + 60)");

  // 6. Orders: validation, unavailable payment, oversell protection
  const S = prod.variants.find((v) => v.size === "S")!.id;
  const M = prod.variants.find((v) => v.size === "M")!.id;
  const base = { fullName: "QA Tester", phone: "01012345678", email: "", zoneId: cairo!.id, area: "Nasr City", address: "QA street 1, floor 2", notes: "", locale: "ar" };
  let o = await json("/api/orders", { ...base, phone: "123", paymentMethod: "cod", items: [{ variantId: S, quantity: 1 }] });
  ok(o.status === 400 && o.body?.error?.fields?.phone === "phone", "invalid phone is rejected with a field error");
  o = await json("/api/orders", { ...base, paymentMethod: "card", items: [{ variantId: S, quantity: 1 }] });
  ok(o.body?.error?.code === "payment_method_unavailable", "card order refused while cards are not connected");
  o = await json("/api/orders", { ...base, paymentMethod: "cod", items: [{ variantId: M, quantity: 1 }] });
  ok(o.status === 409 && o.body?.error?.code === "stock", "sold-out size cannot be ordered");
  const burst = await Promise.all([1, 2, 3, 4, 5].map(() => json("/api/orders", { ...base, paymentMethod: "cod", items: [{ variantId: S, quantity: 1 }] })));
  const placed = burst.filter((b) => b.status === 201);
  ok(placed.length === 3 && burst.filter((b) => b.status === 409).length === 2, "5 buyers at once for 3 pieces: exactly 3 orders, no overselling", burst.map((b) => b.status).join(","));
  const stockNow = await db.query.variants.findFirst({ where: eq(schema.variants.id, S) });
  ok(stockNow?.stock === 0, "stock went down to 0");
  const first = placed[0].body as { orderNumber: string; token: string };
  ok(/^VLK-\d{6}-[A-Z0-9]{5}$/.test(first.orderNumber), "order number looks like VLK-YYMMDD-XXXXX", first.orderNumber);
  ok((await get(`/ar/order/${first.orderNumber}?t=${first.token}`)).html.includes(first.orderNumber), "confirmation page opens with its private link");
  ok((await get(`/ar/order/${first.orderNumber}?t=wrong`)).status === 404, "confirmation page refuses a wrong link");
  ok((await get(`/ar/track?n=${first.orderNumber}&p=01012345678`)).html.includes("قيد المراجعة"), "order tracking by number + phone shows status");
  ok((await get(`/ar/track?n=${first.orderNumber}&p=01099999999`)).html.includes("مالقيناش"), "tracking with the wrong phone shows nothing");

  // 7. Admin cancels an order: stock comes back
  const orderRow = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, first.orderNumber) });
  ok((await get("/admin/orders", adminCookie)).html.includes(first.orderNumber), "order appears in admin orders list");
  res = await submit(`/admin/orders/${orderRow!.id}`, { id: String(orderRow!.id), status: "cancelled", courier: "", trackingNumber: "", paymentStatus: "unpaid", note: "QA" }, { cookie: adminCookie });
  const afterCancel = await db.query.variants.findFirst({ where: eq(schema.variants.id, S) });
  ok(afterCancel?.stock === 1, "cancelling an order puts the piece back in stock", String(afterCancel?.stock));
  const second = placed[1].body as { orderNumber: string };
  const o2 = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, second.orderNumber) });
  await submit(`/admin/orders/${o2!.id}`, { id: String(o2!.id), status: "shipped", courier: "Bosta", trackingNumber: "QA123456", paymentStatus: "unpaid", note: "" }, { cookie: adminCookie });
  const o2After = await db.query.orders.findFirst({ where: eq(schema.orders.id, o2!.id) });
  ok(o2After?.status === "shipped" && o2After.trackingNumber === "QA123456", "admin marks an order shipped with a tracking number");

  // 8. Payments webhook refuses unsigned calls
  const wh = await fetch(`${BASE}/api/payments/paymob/webhook?hmac=abc`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "TRANSACTION", obj: { success: true, order: { merchant_order_id: second.orderNumber } } }) });
  ok(wh.status === 401, "payment webhook with a bad signature is refused");
  const stillUnpaid = await db.query.orders.findFirst({ where: eq(schema.orders.id, o2!.id) });
  ok(stillUnpaid?.paymentStatus === "unpaid", "a fake payment callback does not mark the order paid");

  // 9. Customer account
  res = await submit("/ar/account", { name: "QA Customer", phone: "01198765432", email: "", password: "qa-password-123", locale: "ar" }, { marker: "name" });
  const custCookie = (res.setCookie.match(/volk_customer=[^;]+/) ?? [""])[0];
  ok(custCookie, "customer can create an account", `${res.status}`);
  ok((await get("/ar/account", custCookie)).html.includes("أهلاً، QA"), "signed-in customer sees their account");

  // 11. Refer a friend, store credit and discount codes
  await db.update(schema.variants).set({ stock: 20 }).where(eq(schema.variants.id, S));
  const setStatus = async (num: string, status: string) => {
    const row = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, num) });
    await submit(`/admin/orders/${row!.id}`, { id: String(row!.id), status, courier: "", trackingNumber: "", paymentStatus: "unpaid", note: "" }, { cookie: adminCookie });
    return db.query.orders.findFirst({ where: eq(schema.orders.id, row!.id) });
  };
  const linkBal = async (id: number) => (await db.select({ a: schema.creditLedger.amount }).from(schema.creditLedger).where(eq(schema.creditLedger.referralLinkId, id))).reduce((t, r) => t + r.a, 0);
  const balanceOf = async (phone: string) => (await db.query.customers.findFirst({ where: eq(schema.customers.phone, phone) }))?.creditBalance;
  const item = [{ variantId: S, quantity: 1 }];
  // General store credit now only comes from the owner (old friend codes are gone).
  let rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id, code: "VKABCDE" });
  ok(rq.body?.codeError === "code_invalid", "old-style friend codes no longer give a discount");
  res = await submit("/admin/discounts", { phone: "01198765432", amount: "100", note: "QA" }, { cookie: adminCookie, marker: "amount" });
  ok((await balanceOf("01198765432")) === 100, "owner can give a customer store credit", `${res.status}`);
  rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id, code: "NOPE123" });
  ok(rq.body?.codeError === "code_invalid", "unknown code is reported");
  o = await json("/api/orders", { ...base, phone: "01033334444", paymentMethod: "cod", items: item, code: "NOPE123" });
  ok(o.status === 400 && o.body?.error?.code === "code_invalid", "an order with a wrong code is refused instead of charging full price silently");

  rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id, useCredit: true }, custCookie);
  ok(rq.body?.creditAvailable === 100 && rq.body?.creditUsed === 100 && rq.body?.total === 460, "signed-in customer can spend credit at checkout", JSON.stringify(rq.body));
  rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id, useCredit: true });
  ok(rq.body?.creditUsed === 0, "guests have no credit to spend");
  o = await json("/api/orders", { ...base, phone: "01198765432", paymentMethod: "cod", items: item, useCredit: true }, custCookie);
  ok(o.status === 201, "order paid partly with credit", JSON.stringify(o.body));
  const creditOrder = o.body as { orderNumber: string };
  const co = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, creditOrder.orderNumber) });
  ok(co?.creditUsed === 100 && co.total === 460 && (await balanceOf("01198765432")) === 0, "credit is taken from the balance");
  await setStatus(creditOrder.orderNumber, "cancelled");
  ok((await balanceOf("01198765432")) === 100, "cancelling the order gives the credit back");

  res = await submit("/admin/discounts", { code: "qa10", kind: "percent", value: "10", minSubtotal: "", maxUses: "1", oncePerCustomer: "on", startsAt: "", endsAt: "" }, { cookie: adminCookie, marker: "maxUses" });
  const dc = await db.query.discountCodes.findFirst({ where: eq(schema.discountCodes.code, "QA10") });
  ok(dc?.kind === "percent" && dc.value === 10 && dc.maxUses === 1, "admin creates a discount code", `${res.status} ${res.html.slice(0, 200)}`);
  ok((await get("/admin/discounts", adminCookie)).html.includes("QA10"), "discount code is listed in the admin");
  rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id, code: " qa10 " });
  ok(rq.body?.discount?.amount === 50 && rq.body?.total === 510, "10% code takes 50 off 500", JSON.stringify(rq.body));
  o = await json("/api/orders", { ...base, phone: "01055556666", paymentMethod: "cod", items: item, code: "QA10" });
  ok(o.status === 201, "order with a discount code");
  const codeOrder = o.body as { orderNumber: string };
  o = await json("/api/orders", { ...base, phone: "01077778888", paymentMethod: "cod", items: item, code: "QA10" });
  ok(o.body?.error?.code === "code_used_up", "a code with 1 use can't be used a second time");
  await setStatus(codeOrder.orderNumber, "cancelled");
  ok((await db.query.discountCodes.findFirst({ where: eq(schema.discountCodes.id, dc!.id) }))?.usedCount === 0, "cancelling frees the code use again");

  // 12. Share and earn: product links (all numbers below are test values, not offers)
  const pid = prod.id;
  const slugPath = `/ar/product/${prod.slug}`;
  ok(!(await get(slugPath)).html.includes("data-share-earn"), "no share box while the program is off");
  res = await submit("/admin/referrals", { productId: String(pid), unitCost: "200", packaging: "20", shippingCost: "0", paymentFee: "10", returnRatePct: "10", returnCost: "100", creditPerOrder: "300", ordersForGift: "2", maxGifts: "", giftShippingPayer: "customer", giftShippingCost: "", enabled: "on" }, { cookie: adminCookie, marker: "creditPerOrder" });
  ok(res.html.includes("صافي الطلب") && !(await db.query.referralPrograms.findFirst({ where: eq(schema.referralPrograms.productId, pid) })), "credit bigger than the order's net is refused", res.html.slice(0, 200));
  res = await submit("/admin/referrals", { productId: String(pid), unitCost: "200", packaging: "20", shippingCost: "0", paymentFee: "10", returnRatePct: "10", returnCost: "100", creditPerOrder: "50", ordersForGift: "2", maxGifts: "", giftShippingPayer: "customer", giftShippingCost: "", enabled: "on" }, { cookie: adminCookie, marker: "creditPerOrder" });
  ok(res.html.includes("نافذة الإحالة") && !(await db.query.referralPrograms.findFirst({ where: eq(schema.referralPrograms.productId, pid) })), "program can't go live before the shared windows are set");
  res = await submit("/admin/referrals", { referralWindowDays: "30", returnWindowDays: "14", creditCap: "" }, { cookie: adminCookie, marker: "referralWindowDays" });
  res = await submit("/admin/referrals", { productId: String(pid), unitCost: "200", packaging: "20", shippingCost: "0", paymentFee: "10", returnRatePct: "10", returnCost: "100", creditPerOrder: "50", ordersForGift: "1", maxGifts: "", giftShippingPayer: "customer", giftShippingCost: "", enabled: "on" }, { cookie: adminCookie, marker: "creditPerOrder" });
  ok(res.html.includes("أو أكتر عشان الهدية تتغطى"), "too few orders for the gift is refused (calculator says 2)");
  res = await submit("/admin/referrals", { productId: String(pid), unitCost: "200", packaging: "20", shippingCost: "0", paymentFee: "10", returnRatePct: "10", returnCost: "100", creditPerOrder: "50", ordersForGift: "2", maxGifts: "", giftShippingPayer: "customer", giftShippingCost: "", enabled: "on" }, { cookie: adminCookie, marker: "creditPerOrder" });
  const progRow = await db.query.referralPrograms.findFirst({ where: eq(schema.referralPrograms.productId, pid) });
  ok(progRow?.enabled && progRow.creditPerOrder === 50 && progRow.ordersForGift === 2, "owner switches the program on with valid numbers", res.html.slice(0, 200));
  let pp = await get(slugPath);
  ok(pp.html.includes("data-share-earn") && pp.html.includes(`/ar/account?take=${pid}`) && pp.html.includes("الشحن عليك"), "product page shows share-and-earn with the gift's shipping");
  const guestTake = await get(`/ar/account?take=${pid}`);
  ok(guestTake.html.includes("سجّل برقم موبايلك") && guestTake.html.includes(`value="/ar/account?take=${pid}"`), "a guest is asked to sign up and comes back to the link");
  const mine = await get(`/ar/account?take=${pid}`, custCookie);
  const link = await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.productId, pid) });
  ok(link && mine.html.includes(`data-link-card="${link.code}"`) && mine.html.includes("٠ من ٢"), "signed-in customer gets a link and sees 0 of 2", mine.html.slice(0, 100));
  await get(`/ar/account?take=${pid}`, custCookie);
  ok((await db.select().from(schema.referralLinks).where(eq(schema.referralLinks.productId, pid))).length === 1, "taking the link again doesn't make a second one");

  const visit = await fetch(`${BASE}${slugPath}?r=${link!.code.toLowerCase()}`, { redirect: "manual", headers: { "x-real-ip": ip() } });
  const rc = ((visit.headers.get("set-cookie") ?? "").match(/volk_r=[^;]+/) ?? [""])[0];
  ok(rc.startsWith(`volk_r=${link!.code}.`), "opening a link remembers it in the browser", rc);
  ok((await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) }))?.clicks === 1, "link clicks are counted");
  const fromLink = (phone: string, extra: Record<string, unknown> = {}, cookie = rc) => json("/api/orders", { ...base, phone, paymentMethod: "cod", items: item, ...extra }, cookie);
  o = await fromLink("01011110001");
  ok(o.status === 201, "friend orders from the link", JSON.stringify(o.body));
  let lo = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, o.body.orderNumber) });
  ok(lo?.referralLinkId === link!.id && lo.referralState === "pending" && lo.referralCredit === 50 && lo.total === 560, "order is tied to the link, buyer pays full price");
  const friendA = lo!;
  o = await json("/api/orders", { ...base, phone: "01198765432", paymentMethod: "cod", items: item }, `${custCookie}; ${rc}`);
  lo = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, o.body.orderNumber) });
  ok(o.status === 201 && !lo?.referralLinkId, "buying from your own link doesn't count");
  await setStatus(lo!.orderNumber, "cancelled");
  o = await fromLink("01011110001", { area: "Other", address: "Another street 9" });
  lo = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, o.body.orderNumber) });
  ok(o.status === 201 && !lo?.referralLinkId, "the same mobile number counts once per link");
  await setStatus(lo!.orderNumber, "cancelled");
  o = await fromLink("01011110002");
  lo = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, o.body.orderNumber) });
  ok(lo?.referralLinkId === link!.id && lo.referralFlags.includes("same_address"), "same address with another number is flagged for review");
  const friendB = lo!;
  o = await fromLink("01011110003", {}, `volk_r=${link!.code}.${Date.now() - 31 * 86_400_000}`);
  lo = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, o.body.orderNumber) });
  ok(o.status === 201 && !lo?.referralLinkId, "a link opened before the window doesn't count");
  await setStatus(lo!.orderNumber, "cancelled");

  const review = async () => (await get("/admin/referrals", adminCookie)).html;
  await setStatus(friendA.orderNumber, "shipped");
  await setStatus(friendA.orderNumber, "delivered");
  ok(!(await review()).includes(`data-review="${friendA.orderNumber}"`), "delivered but not paid: not ready yet");
  const pay = async (id: number) => db.update(schema.orders).set({ paymentStatus: "paid" }).where(eq(schema.orders.id, id));
  await pay(friendA.id);
  ok(!(await review()).includes(`data-review="${friendA.orderNumber}"`), "paid but inside the return window: not ready yet");
  const backdate = async (id: number) => db.update(schema.orders).set({ deliveredAt: new Date(Date.now() - 15 * 86_400_000) }).where(eq(schema.orders.id, id));
  await backdate(friendA.id);
  ok((await review()).includes(`data-review="${friendA.orderNumber}"`), "delivered, paid and past the return window: waiting for the owner's OK");
  ok((await linkBal(link!.id)) === 0, "no credit before the owner approves");
  res = await submit("/admin/referrals", { orderId: String(friendA.id), decision: "approve" }, { cookie: adminCookie, marker: "decision" });
  ok((await linkBal(link!.id)) === 50 && (await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) }))?.progress === 1, "approving gives 50 credit and 1 step");
  ok(!(await review()).includes(`data-review="${friendA.orderNumber}"`), "an approved order leaves the review list");
  ok((await get("/ar/account", custCookie)).html.includes("١ من ٢"), "My links shows 1 of 2");

  rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id }, custCookie);
  ok(rq.body?.linkOffers?.[0]?.kind === "credit" && rq.body?.linkOffers?.[0]?.amount === 50 && !rq.body?.link, "credit is offered but not used until ticked", JSON.stringify(rq.body));
  rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id, useLinkCredit: true }, custCookie);
  ok(rq.body?.link?.amount === 50 && rq.body?.total === 510, "ticking it takes 50 off the hoodie (500 - 50 + 60)");
  rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id, useLinkCredit: true });
  ok(!rq.body?.link, "guests have no product credit");
  o = await json("/api/orders", { ...base, phone: "01198765432", paymentMethod: "cod", items: item, useLinkCredit: true }, custCookie);
  lo = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, o.body.orderNumber) });
  let lk = await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) });
  ok(lo?.linkCreditUsed === 50 && lo.total === 510 && (await linkBal(link!.id)) === 0 && lk?.progress === 0, "buying with the credit uses it and starts the count again");
  await setStatus(lo!.orderNumber, "cancelled");
  lk = await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) });
  ok((await linkBal(link!.id)) === 50 && lk?.progress === 1, "cancelling that order gives the credit and the step back");

  await setStatus(friendB.orderNumber, "shipped");
  await setStatus(friendB.orderNumber, "delivered");
  await pay(friendB.id);
  await backdate(friendB.id);
  ok((await review()).includes("نفس عنوان"), "the flagged order shows its warning in the review list");
  await submit("/admin/referrals", { orderId: String(friendB.id), decision: "approve" }, { cookie: adminCookie, marker: "decision" });
  ok((await get("/ar/account", custCookie)).html.includes("٢ من ٢"), "My links shows 2 of 2");
  rq = await json("/api/cart/quote", { items: item, zoneId: cairo!.id }, custCookie);
  ok(rq.body?.link?.kind === "gift" && rq.body?.link?.amount === 500 && rq.body?.total === 60, "at 2 of 2 the hoodie is a gift, customer pays shipping only", JSON.stringify(rq.body));
  o = await json("/api/orders", { ...base, phone: "01198765432", paymentMethod: "cod", items: item }, custCookie);
  const giftOrder = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, o.body.orderNumber) });
  lk = await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) });
  ok(giftOrder?.isGift && giftOrder.total === 60 && lk?.progress === 0 && lk.giftsTaken === 1 && (await linkBal(link!.id)) === 0, "gift order: count and credit reset, gift counted");
  await setStatus(giftOrder!.orderNumber, "cancelled");
  lk = await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) });
  ok(lk?.progress === 2 && lk.giftsTaken === 0 && (await linkBal(link!.id)) === 100, "cancelling the gift puts everything back");

  res = await submit(`/admin/orders/${friendA.id}`, { returned: "1" }, { cookie: adminCookie, marker: "returned" });
  lo = await db.query.orders.findFirst({ where: eq(schema.orders.id, friendA.id) });
  lk = await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) });
  ok(lo?.returnedAt && lo.referralState === "void" && lk?.progress === 1 && (await linkBal(link!.id)) === 50, "a return after approval takes the credit and the step back", `${res.status}`);

  // Cash-out (wallet / InstaPay), off unless the owner allows it
  ok(!(await get("/ar/account", custCookie)).html.includes("data-cash-out"), "no cash-out while the owner hasn't allowed it");
  await submit("/admin/referrals", { referralWindowDays: "30", returnWindowDays: "14", creditCap: "", creditCashable: "on", minWithdrawal: "100" }, { cookie: adminCookie, marker: "referralWindowDays" });
  let acc = await get("/ar/account", custCookie);
  ok(!acc.html.includes("data-cash-out") && acc.html.includes("تقدر تسحب من"), "below the minimum: shows the minimum, no form");
  await submit("/admin/referrals", { referralWindowDays: "30", returnWindowDays: "14", creditCap: "", creditCashable: "on", minWithdrawal: "" }, { cookie: adminCookie, marker: "referralWindowDays" });
  acc = await get("/ar/account", custCookie);
  ok(acc.html.includes("data-cash-out"), "with cash-out on, the customer sees the form");
  res = await submit("/ar/account", { linkId: String(link!.id), method: "wallet", account: "12345", locale: "ar" }, { cookie: custCookie, marker: "account" });
  ok(!(await db.query.withdrawals.findFirst()) && (await linkBal(link!.id)) === 50, "a wrong wallet number is refused");
  res = await submit("/ar/account", { linkId: String(link!.id), method: "wallet", account: "0100 111 2222", locale: "ar" }, { cookie: custCookie, marker: "account" });
  let wd = await db.query.withdrawals.findFirst({ where: eq(schema.withdrawals.referralLinkId, link!.id) });
  lk = await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) });
  ok(wd?.status === "pending" && wd.amount === 50 && wd.account === "01001112222" && (await linkBal(link!.id)) === 0 && lk?.progress === 0, "cash-out request takes the whole credit and starts the count again", `${res.status}`);
  acc = await get("/ar/account", custCookie);
  ok(acc.html.includes('data-withdrawal="pending"') && !acc.html.includes("data-cash-out"), "the customer sees it on its way, no second request");
  ok((await get("/admin/referrals", adminCookie)).html.includes(`data-cash-out-row="${wd!.id}"`), "owner sees the cash-out request");
  await submit("/admin/referrals", { withdrawalId: String(wd!.id), decision: "reject" }, { cookie: adminCookie, marker: "withdrawalId" }).catch(() => null);
  wd = await db.query.withdrawals.findFirst({ where: eq(schema.withdrawals.id, wd!.id) });
  lk = await db.query.referralLinks.findFirst({ where: eq(schema.referralLinks.id, link!.id) });
  ok(wd?.status === "rejected" && (await linkBal(link!.id)) === 50 && lk?.progress === 1, "rejecting gives the credit and the count back", wd?.status);
  res = await submit("/ar/account", { linkId: String(link!.id), method: "instapay", account: "QA.User@InstaPay", locale: "ar" }, { cookie: custCookie, marker: "account" });
  wd = await db.query.withdrawals.findFirst({ where: eq(schema.withdrawals.status, "pending") });
  ok(wd?.method === "instapay" && wd.account === "qa.user@instapay", "InstaPay address is accepted");
  await submit("/admin/referrals", { withdrawalId: String(wd!.id), decision: "paid", reference: "IPN-123" }, { cookie: adminCookie, marker: "reference" });
  wd = await db.query.withdrawals.findFirst({ where: eq(schema.withdrawals.id, wd!.id) });
  ok(wd?.status === "paid" && wd.reference === "IPN-123" && (await linkBal(link!.id)) === 0, "owner marks it sent with the transfer number");
  ok((await get("/ar/account", custCookie)).html.includes('data-withdrawal="paid"'), "the customer sees it was sent");

  await db.update(schema.referralLinks).set({ status: "paused" }).where(eq(schema.referralLinks.id, link!.id));
  o = await fromLink("01011110004", { area: "Zamalek", address: "QA paused street 4" });
  lo = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, o.body.orderNumber) });
  ok(o.status === 201 && !lo?.referralLinkId, "a paused link doesn't count new orders");

  // 10. Staff-only pages
  ok((await get("/admin/settings")).location?.endsWith("/admin/login"), "settings page is protected");
}

main()
  .catch((e) => ok(false, "test run crashed", e instanceof Error ? e.stack : String(e)))
  .finally(async () => {
    // clean up: QA customer, QA product and its orders/images, shipping fee
    await db.delete(schema.customers).where(eq(schema.customers.phone, "01198765432")).catch(() => {});
    await db.delete(schema.discountCodes).where(eq(schema.discountCodes.code, "QA10")).catch(() => {});
    await db.update(schema.shippingZones).set({ fee: null }).catch(() => {});
    await db.delete(schema.settings).where(eq(schema.settings.key, "productReferral")).catch(() => {});
    await db.update(schema.products).set({ isTest: true }).where(like(schema.products.slug, "qa-test-%")).catch(() => {});
    execFileSync("npx", ["tsx", "scripts/test-data.ts", "clear"], { stdio: "inherit" });
    const passed = results.filter((r) => r[0]).length;
    for (const [pass, name, info] of results) console.log(`${pass ? "PASS" : "FAIL"}  ${name}${info && !pass ? `  -> ${info}` : ""}`);
    console.log(`\n${passed}/${results.length} passed`);
    await pool.end();
    if (passed !== results.length) process.exitCode = 1;
  });
