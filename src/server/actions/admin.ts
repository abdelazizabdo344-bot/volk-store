"use server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { normalizeEgPhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { ADMIN_COOKIE, clearSessionCookie, setSessionCookie, signSession } from "@/lib/session";
import { cleanSizeChart, MEASURES, type SizeChart } from "@/lib/size-chart";
import { slugify } from "@/lib/slug";
import { ADMIN_SESSION_SEC, requireAdmin, verifyAdminLogin } from "@/server/auth";
import { OrderError, updateOrderStatus, ORDER_STATUSES } from "@/server/orders";
import { paymentProviderStatus } from "@/server/payments";
import { getSettings, saveSetting } from "@/server/settings";
import { deleteImage, saveImage } from "@/server/storage";

export type FormState = { ok?: boolean; error?: string; id?: number } | undefined;

/* ---------- auth ---------- */

export async function adminLogin(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await rateLimit("admin-login", 8, 15 * 60_000))) return { error: "محاولات كتير. استنى ربع ساعة وجرّب تاني." };
  const email = String(fd.get("email") ?? "").slice(0, 120);
  const password = String(fd.get("password") ?? "").slice(0, 200);
  const user = email && password ? await verifyAdminLogin(email, password) : null;
  if (!user) return { error: "الإيميل أو كلمة السر غلط." };
  await setSessionCookie(ADMIN_COOKIE, await signSession({ sub: String(user.id), kind: "admin", role: user.role }, ADMIN_SESSION_SEC), ADMIN_SESSION_SEC);
  redirect("/admin");
}

export async function adminLogout() {
  await clearSessionCookie(ADMIN_COOKIE);
  redirect("/admin/login");
}

/* ---------- products ---------- */

const variantSchema = z.object({
  size: z.string().trim().min(1).max(10),
  colorKey: z.string().trim().min(1).max(40),
  colorNameAr: z.string().trim().min(1).max(40),
  colorNameEn: z.string().trim().min(1).max(40),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  sku: z.string().trim().max(60).optional().default(""),
  stock: z.number().int().min(0).max(100000),
});
const imageMetaSchema = z.object({ id: z.number().int(), kind: z.enum(["model", "product"]), colorKey: z.string().max(40).nullable(), sort: z.number().int(), remove: z.boolean() });

const productSchema = z.object({
  id: z.coerce.number().int().optional(),
  nameAr: z.string().trim().min(2, "اكتب اسم المنتج بالعربي").max(120),
  nameEn: z.string().trim().min(2, "اكتب اسم المنتج بالإنجليزي").max(120),
  slug: z.string().trim().max(80).optional().default(""),
  categoryId: z.coerce.number().int().positive("اختار القسم"),
  descriptionAr: z.string().trim().max(4000).default(""),
  descriptionEn: z.string().trim().max(4000).default(""),
  materialsAr: z.string().trim().max(1000).default(""),
  materialsEn: z.string().trim().max(1000).default(""),
  price: z.coerce.number().int("السعر لازم يكون رقم صحيح").positive("اكتب السعر"),
  compareAtPrice: z.union([z.literal(""), z.coerce.number().int().positive()]).optional(),
  status: z.enum(["draft", "active", "archived"]),
  featured: z.string().optional(),
  modelHeight: z.union([z.literal(""), z.coerce.number().int("طول الموديل لازم يكون رقم صحيح بالسنتي").min(120, "طول الموديل بالسنتي، مثلاً 180").max(230, "طول الموديل بالسنتي، مثلاً 180")]).optional(),
  modelSize: z.string().trim().max(10).optional().default(""),
});
const sizeChartSchema = z.object({
  measures: z.array(z.enum(MEASURES)).max(MEASURES.length),
  rows: z.array(z.object({ size: z.string().trim().min(1).max(10), values: z.array(z.number().min(0).max(500).nullable()).max(MEASURES.length) })).max(30),
});

export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = productSchema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "في بيانات ناقصة" };
  const d = parsed.data;
  let variantRows: z.infer<typeof variantSchema>[];
  let imageMeta: z.infer<typeof imageMetaSchema>[];
  try {
    variantRows = z.array(variantSchema).max(200).parse(JSON.parse(String(fd.get("variants") ?? "[]")));
    imageMeta = z.array(imageMetaSchema).max(60).parse(JSON.parse(String(fd.get("imageMeta") ?? "[]")));
  } catch {
    return { error: "بيانات المقاسات أو الألوان مش مظبوطة" };
  }
  let sizeChart: SizeChart | null;
  try {
    const raw = String(fd.get("sizeChart") ?? "");
    sizeChart = raw ? cleanSizeChart(sizeChartSchema.parse(JSON.parse(raw)), [...new Set(variantRows.map((v) => v.size))]) : null;
  } catch {
    return { error: "أرقام جدول المقاسات مش مظبوطة" };
  }
  const modelHeight = d.modelHeight === "" || d.modelHeight === undefined ? null : d.modelHeight;
  const modelSize = d.modelSize || null;
  const seen = new Set<string>();
  for (const v of variantRows) {
    const k = `${v.size}|${v.colorKey}`;
    if (seen.has(k)) return { error: `المقاس ${v.size} باللون ${v.colorNameAr} متكرر` };
    seen.add(k);
  }
  const compareAt = d.compareAtPrice === "" || d.compareAtPrice === undefined ? null : d.compareAtPrice;
  if (compareAt !== null && compareAt <= d.price) return { error: "السعر قبل الخصم لازم يكون أكبر من السعر الحالي" };
  if (d.status === "active" && variantRows.length === 0) return { error: "علشان تنشر المنتج، ضيف مقاس ولون واحد على الأقل" };

  const files = fd.getAll("newImages").filter((f): f is File => f instanceof File && f.size > 0);
  const newKind = fd.get("newKind") === "model" ? "model" : "product";
  const newColor = String(fd.get("newColor") ?? "") || null;
  const remaining = imageMeta.filter((m) => !m.remove).length + files.length;
  if (d.status === "active" && remaining === 0) return { error: "علشان تنشر المنتج، ارفع صورة واحدة على الأقل" };

  let slug = slugify(d.slug || d.nameEn) || `product-${Date.now().toString(36)}`;
  const clash = await db.query.products.findFirst({ where: eq(schema.products.slug, slug) });
  if (clash && clash.id !== d.id) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const uploaded: { url: string; width: number; height: number }[] = [];
  try {
    for (const f of files.slice(0, 20)) uploaded.push(await saveImage(f, "products"));
  } catch (e) {
    for (const u of uploaded) await deleteImage(u.url);
    const m = e instanceof Error ? e.message : "";
    return { error: m === "image_too_large" ? "صورة أكبر من ١٠ ميجا" : m === "unsupported_image_type" ? "الصور لازم تكون JPG أو PNG أو WebP" : "مقدرناش نحفظ الصور" };
  }

  const values = {
    slug,
    categoryId: d.categoryId,
    nameAr: d.nameAr,
    nameEn: d.nameEn,
    descriptionAr: d.descriptionAr,
    descriptionEn: d.descriptionEn,
    materialsAr: d.materialsAr,
    materialsEn: d.materialsEn,
    price: d.price,
    compareAtPrice: compareAt,
    sizeChart,
    modelHeight,
    modelSize,
    status: d.status,
    featured: d.featured === "on",
    updatedAt: new Date(),
  };

  const removedUrls: string[] = [];
  const id = await db.transaction(async (tx) => {
    let pid = d.id;
    if (pid) {
      const [u] = await tx.update(schema.products).set(values).where(eq(schema.products.id, pid)).returning({ id: schema.products.id });
      if (!u) throw new Error("not_found");
    } else {
      const [c] = await tx.insert(schema.products).values(values).returning({ id: schema.products.id });
      pid = c.id;
    }
    // variants: upsert by size+colour, drop the ones no longer listed
    for (const v of variantRows) {
      await tx
        .insert(schema.variants)
        .values({ productId: pid, ...v, sku: v.sku || null })
        .onConflictDoUpdate({
          target: [schema.variants.productId, schema.variants.size, schema.variants.colorKey],
          set: { colorNameAr: v.colorNameAr, colorNameEn: v.colorNameEn, colorHex: v.colorHex, sku: v.sku || null, stock: v.stock },
        });
    }
    const keep = variantRows.map((v) => sql`(${v.size}, ${v.colorKey})`);
    if (keep.length) {
      await tx.execute(sql`delete from variants where product_id = ${pid} and (size, color_key) not in (${sql.join(keep, sql`, `)})`);
    } else {
      await tx.delete(schema.variants).where(eq(schema.variants.productId, pid));
    }
    // images
    if (imageMeta.length) {
      const existing = await tx.select().from(schema.productImages).where(and(eq(schema.productImages.productId, pid), inArray(schema.productImages.id, imageMeta.map((m) => m.id))));
      for (const m of imageMeta) {
        const row = existing.find((e) => e.id === m.id);
        if (!row) continue;
        if (m.remove) {
          await tx.delete(schema.productImages).where(eq(schema.productImages.id, m.id));
          removedUrls.push(row.url);
        } else {
          await tx.update(schema.productImages).set({ kind: m.kind, colorKey: m.colorKey, sort: m.sort }).where(eq(schema.productImages.id, m.id));
        }
      }
    }
    const maxSort = imageMeta.reduce((n, m) => Math.max(n, m.sort), -1);
    if (uploaded.length) {
      await tx.insert(schema.productImages).values(uploaded.map((u, i) => ({ productId: pid!, url: u.url, width: u.width, height: u.height, kind: newKind, colorKey: newColor, sort: maxSort + 1 + i })));
    }
    return pid;
  }).catch(async (e) => {
    for (const u of uploaded) await deleteImage(u.url);
    throw e;
  });
  for (const u of removedUrls) await deleteImage(u);
  revalidatePath("/", "layout");
  redirect(`/admin/products/${id}?saved=${Date.now().toString(36)}`);
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const p = await db.query.products.findFirst({ where: eq(schema.products.id, id), with: { images: true } });
  if (!p) redirect("/admin/products");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.orderItems).where(eq(schema.orderItems.productId, id));
  if (n > 0) {
    // Keep it for order history; just take it off the store.
    await db.update(schema.products).set({ status: "archived", updatedAt: new Date() }).where(eq(schema.products.id, id));
    revalidatePath("/", "layout");
    redirect("/admin/products?archived=1");
  }
  await db.delete(schema.products).where(eq(schema.products.id, id));
  for (const i of p.images) await deleteImage(i.url);
  revalidatePath("/", "layout");
  redirect("/admin/products?deleted=1");
}

/* ---------- orders ---------- */

export async function updateOrder(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(fd.get("id"));
  const status = String(fd.get("status") ?? "");
  const courier = String(fd.get("courier") ?? "").trim().slice(0, 40) || null;
  const trackingNumber = String(fd.get("trackingNumber") ?? "").trim().slice(0, 80) || null;
  const paymentStatus = String(fd.get("paymentStatus") ?? "");
  const note = String(fd.get("note") ?? "").trim().slice(0, 300) || undefined;
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) return { error: "حالة غير معروفة" };
  try {
    await updateOrderStatus(id, status as (typeof ORDER_STATUSES)[number], admin.email, note);
  } catch (e) {
    if (e instanceof OrderError && e.code === "already_cancelled") return { error: "الطلب ده اتلغى، ومينفعش يتغير." };
    if (e instanceof OrderError && e.code === "not_found") return { error: "الطلب مش موجود" };
    throw e;
  }
  const set: Partial<typeof schema.orders.$inferInsert> = { courier, trackingNumber, updatedAt: new Date() };
  if (["unpaid", "paid", "refunded"].includes(paymentStatus)) {
    const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id) });
    // Online payments are set by the gateway; staff may only record cash collected or a refund.
    if (o && (o.paymentMethod === "cod" || paymentStatus === "refunded")) set.paymentStatus = paymentStatus as "unpaid" | "paid" | "refunded";
  }
  await db.update(schema.orders).set(set).where(eq(schema.orders.id, id));
  revalidatePath(`/admin/orders/${id}`);
  return { ok: true };
}

/* ---------- settings ---------- */

const str = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? "").trim().slice(0, max);
const urlOrEmpty = (v: string) => (/^https:\/\/[^\s]+$/.test(v) ? v : "");

export async function saveStoreSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const s = await getSettings();
  const wa = str(fd, "whatsappNumber", 20).replace(/\D/g, "");
  if (wa && !/^201[0125]\d{8}$/.test(wa)) return { error: "رقم الواتساب لازم يكون بالشكل 2010xxxxxxxx (بكود مصر 20)" };
  const email = str(fd, "email", 120);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: "الإيميل مش مظبوط" };
  await saveSetting("store", { ...s.store, whatsappNumber: wa, email, announcementAr: str(fd, "announcementAr", 140), announcementEn: str(fd, "announcementEn", 140) });
  await saveSetting("social", { instagram: urlOrEmpty(str(fd, "instagram")), facebook: urlOrEmpty(str(fd, "facebook")), tiktok: urlOrEmpty(str(fd, "tiktok")) });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function savePaymentSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const providers = paymentProviderStatus();
  const want = { cod: fd.get("cod") === "on", wallet: fd.get("wallet") === "on", card: fd.get("card") === "on" };
  if (want.wallet && !providers.wallet) return { error: "المحافظ الإلكترونية مش متوصلة بـ Paymob لسه، فمينفعش تتفعّل." };
  if (want.card && !providers.card) return { error: "الدفع بالكارت مش متوصل بـ Paymob لسه، فمينفعش يتفعّل." };
  if (!want.cod && !want.wallet && !want.card) return { error: "لازم طريقة دفع واحدة على الأقل تفضل شغالة." };
  await saveSetting("payments", want);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveShippingSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const free = str(fd, "freeShippingOver", 10);
  const freeN = free === "" ? null : Number(free);
  if (freeN !== null && (!Number.isInteger(freeN) || freeN <= 0)) return { error: "حد الشحن المجاني لازم يكون رقم صحيح" };
  const zones = await db.select().from(schema.shippingZones);
  await db.transaction(async (tx) => {
    for (const z of zones) {
      const raw = str(fd, `fee_${z.id}`, 6);
      const fee = raw === "" ? null : Number(raw);
      if (fee !== null && (!Number.isInteger(fee) || fee < 0)) continue;
      await tx.update(schema.shippingZones).set({ fee, active: fd.get(`active_${z.id}`) === "on" }).where(eq(schema.shippingZones.id, z.id));
    }
  });
  const s = await getSettings();
  await saveSetting("shipping", { ...s.shipping, freeShippingOver: freeN });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveHomeSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const s = await getSettings();
  const home = { ...s.home };
  home.heroTitleAr = str(fd, "heroTitleAr", 80);
  home.heroTitleEn = str(fd, "heroTitleEn", 80);
  home.heroSubtitleAr = str(fd, "heroSubtitleAr", 200);
  home.heroSubtitleEn = str(fd, "heroSubtitleEn", 200);
  home.heroVideo = urlOrEmpty(str(fd, "heroVideo"));
  const old: string[] = [];
  try {
    const hero = fd.get("heroImage");
    if (hero instanceof File && hero.size > 0) {
      if (home.heroImage) old.push(home.heroImage);
      home.heroImage = (await saveImage(hero, "site")).url;
    } else if (fd.get("removeHero") === "on" && home.heroImage) {
      old.push(home.heroImage);
      home.heroImage = "";
    }
    const removeEd = new Set(fd.getAll("removeEditorial").map(String));
    const kept = home.editorialImages.filter((u) => !removeEd.has(u));
    old.push(...home.editorialImages.filter((u) => removeEd.has(u)));
    for (const f of fd.getAll("editorial")) if (f instanceof File && f.size > 0 && kept.length < 8) kept.push((await saveImage(f, "site")).url);
    home.editorialImages = kept;
  } catch {
    return { error: "مقدرناش نحفظ الصورة. استخدم JPG أو PNG أو WebP أقل من ١٠ ميجا." };
  }
  await saveSetting("home", home);
  for (const u of old) await deleteImage(u);
  await saveSetting("newsletter", { enabled: fd.get("newsletter") === "on" });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function savePage(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const slug = str(fd, "slug", 40);
  const titleAr = str(fd, "titleAr", 120);
  const titleEn = str(fd, "titleEn", 120);
  if (!titleAr || !titleEn) return { error: "اكتب العنوان بالعربي والإنجليزي" };
  const res = await db
    .update(schema.contentPages)
    .set({ titleAr, titleEn, bodyAr: str(fd, "bodyAr", 20000), bodyEn: str(fd, "bodyEn", 20000), updatedAt: new Date() })
    .where(eq(schema.contentPages.slug, slug))
    .returning({ slug: schema.contentPages.slug });
  if (!res.length) return { error: "الصفحة مش موجودة" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveCategory(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const id = Number(fd.get("id"));
  const nameAr = str(fd, "nameAr", 60);
  const nameEn = str(fd, "nameEn", 60);
  if (!nameAr || !nameEn) return { error: "اكتب اسم القسم بالعربي والإنجليزي" };
  const cat = await db.query.categories.findFirst({ where: eq(schema.categories.id, id) });
  if (!cat) return { error: "القسم مش موجود" };
  let imageUrl = cat.imageUrl;
  const f = fd.get("image");
  try {
    if (f instanceof File && f.size > 0) imageUrl = (await saveImage(f, "site")).url;
    else if (fd.get("removeImage") === "on") imageUrl = null;
  } catch {
    return { error: "مقدرناش نحفظ الصورة" };
  }
  await db.update(schema.categories).set({ nameAr, nameEn, imageUrl }).where(eq(schema.categories.id, id));
  if (cat.imageUrl && cat.imageUrl !== imageUrl) await deleteImage(cat.imageUrl);
  revalidatePath("/", "layout");
  return { ok: true };
}


/* ---------- discounts & referrals ---------- */

const discountSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,20}$/, "الكود من ٣ لـ ٢٠ حرف إنجليزي أو رقم أو شَرطة، من غير مسافات"),
  kind: z.enum(["percent", "fixed"]),
  value: z.coerce.number().int("القيمة لازم تكون رقم صحيح").positive("اكتب قيمة الخصم"),
  minSubtotal: z.union([z.literal(""), z.coerce.number().int().positive()]).optional(),
  maxUses: z.union([z.literal(""), z.coerce.number().int().positive()]).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
});

/** "2026-12-20" from a date input, read as Cairo midnight (start) or end of day (end). */
function cairoDate(v: string | undefined, endOfDay: boolean) {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  return new Date(`${v}T${endOfDay ? "23:59:59" : "00:00:00"}+02:00`);
}

export async function createDiscountCode(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const parsed = discountSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "راجع البيانات" };
  const d = parsed.data;
  if (d.kind === "percent" && d.value > 90) return { error: "الخصم بالنسبة لازم يكون من ١ لـ ٩٠٪" };
  const startsAt = cairoDate(d.startsAt, false);
  const endsAt = cairoDate(d.endsAt, true);
  if (startsAt && endsAt && endsAt < startsAt) return { error: "تاريخ النهاية قبل تاريخ البداية" };
  const clashRef = await db.query.customers.findFirst({ where: eq(schema.customers.referralCode, d.code), columns: { id: true } });
  if (clashRef) return { error: "الكود ده مستخدم ككود إحالة لعميل. اختار كود تاني." };
  try {
    await db.insert(schema.discountCodes).values({
      code: d.code,
      kind: d.kind,
      value: d.value,
      minSubtotal: d.minSubtotal === "" || d.minSubtotal === undefined ? null : d.minSubtotal,
      maxUses: d.maxUses === "" || d.maxUses === undefined ? null : d.maxUses,
      oncePerCustomer: fd.get("oncePerCustomer") === "on",
      startsAt,
      endsAt,
    });
  } catch (e) {
    if (e instanceof Error && "code" in e && (e as { code?: string }).code === "23505") return { error: "الكود ده موجود قبل كده" };
    throw e;
  }
  revalidatePath("/admin/discounts");
  return { ok: true };
}

export async function toggleDiscountCode(fd: FormData) {
  await requireAdmin("owner");
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  await db.update(schema.discountCodes).set({ active: sql`not ${schema.discountCodes.active}` }).where(eq(schema.discountCodes.id, id));
  revalidatePath("/admin/discounts");
}

/** Owner gives or takes store credit by hand (e.g. goodwill after a late delivery). */
export async function adjustCustomerCredit(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin("owner");
  const phone = normalizeEgPhone(str(fd, "phone", 20));
  const amount = Number(str(fd, "amount", 7));
  const note = str(fd, "note", 120) || null;
  if (!phone) return { error: "اكتب رقم موبايل العميل صح" };
  if (!Number.isInteger(amount) || amount === 0) return { error: "اكتب المبلغ (بالسالب علشان تخصم)" };
  const c = await db.query.customers.findFirst({ where: eq(schema.customers.phone, phone) });
  if (!c) return { error: "مفيش عميل عنده حساب بالرقم ده" };
  const ok = await db.transaction(async (tx) => {
    const res = await tx
      .update(schema.customers)
      .set({ creditBalance: sql`${schema.customers.creditBalance} + ${amount}` })
      .where(and(eq(schema.customers.id, c.id), sql`${schema.customers.creditBalance} + ${amount} >= 0`))
      .returning({ id: schema.customers.id });
    if (!res.length) return false;
    await tx.insert(schema.creditLedger).values({ customerId: c.id, amount, reason: "admin_adjust", note: note ?? `by ${admin.email}` });
    return true;
  });
  if (!ok) return { error: `رصيد العميل ${c.creditBalance} ج.م بس، مينفعش يقل عن صفر` };
  revalidatePath("/admin/discounts");
  return { ok: true };
}

/* ---------- share and earn (product links) ---------- */

/** Empty field = not filled yet (null). Anything else must be a whole number in range. */
function optInt(fd: FormData, k: string, min: number, max: number): number | null | "bad" {
  const v = str(fd, k, 9);
  if (v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : "bad";
}

export async function saveReferralGlobals(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const referralWindowDays = optInt(fd, "referralWindowDays", 1, 400);
  const returnWindowDays = optInt(fd, "returnWindowDays", 0, 365);
  const creditCap = optInt(fd, "creditCap", 1, 1_000_000);
  if (referralWindowDays === "bad") return { error: "نافذة الإحالة لازم تكون عدد أيام من ١ لـ ٤٠٠" };
  if (returnWindowDays === "bad") return { error: "مدة الاسترجاع لازم تكون عدد أيام صحيح" };
  const minWithdrawal = optInt(fd, "minWithdrawal", 1, 1_000_000);
  if (creditCap === "bad") return { error: "سقف الرصيد لازم يكون رقم صحيح أو فاضي" };
  if (minWithdrawal === "bad") return { error: "أقل مبلغ للسحب لازم يكون رقم صحيح أو فاضي" };
  await saveSetting("productReferral", { referralWindowDays, returnWindowDays, creditCap, creditCashable: fd.get("creditCashable") === "on", minWithdrawal });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveReferralProgram(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin("owner");
  const productId = Number(fd.get("productId"));
  if (!Number.isInteger(productId)) return { error: "منتج غير معروف" };
  const product = await db.query.products.findFirst({ where: eq(schema.products.id, productId) });
  if (!product) return { error: "منتج غير معروف" };
  const fields = {
    creditPerOrder: optInt(fd, "creditPerOrder", 1, 1_000_000),
    ordersForGift: optInt(fd, "ordersForGift", 1, 1000),
    giftShippingCost: optInt(fd, "giftShippingCost", 0, 1_000_000),
    maxGifts: optInt(fd, "maxGifts", 1, 1000),
    unitCost: optInt(fd, "unitCost", 0, 1_000_000),
    packaging: optInt(fd, "packaging", 0, 1_000_000),
    shippingCost: optInt(fd, "shippingCost", 0, 1_000_000),
    returnRatePct: optInt(fd, "returnRatePct", 0, 100),
    returnCost: optInt(fd, "returnCost", 0, 1_000_000),
    paymentFee: optInt(fd, "paymentFee", 0, 1_000_000),
  };
  const bad = Object.entries(fields).find(([, v]) => v === "bad");
  if (bad) return { error: "في رقم مكتوب غلط. كل الخانات أرقام صحيحة من غير كسور." };
  const values = { ...(fields as Record<keyof typeof fields, number | null>), giftShippingPayer: fd.get("giftShippingPayer") === "brand" ? "brand" : "customer", enabled: fd.get("enabled") === "on" };
  if (values.enabled) {
    const { calcProgram } = await import("@/lib/referral-math");
    const { productReferral: g } = await getSettings();
    const calc = calcProgram(
      { price: product.price, ...values, giftShippingPayer: values.giftShippingPayer as "brand" | "customer" },
      { creditCap: g.creditCap },
    );
    if (calc.missing.length) return { error: "مينفعش تشغّل البرنامج قبل ما كل الأرقام تتملا." };
    if (calc.errors.length) return { error: calc.errors[0] };
    if (g.referralWindowDays === null || g.returnWindowDays === null) return { error: "املا نافذة الإحالة ومدة الاسترجاع في الإعدادات العامة الأول." };
  }
  await db
    .insert(schema.referralPrograms)
    .values({ productId, ...values, updatedAt: new Date() })
    .onConflictDoUpdate({ target: schema.referralPrograms.productId, set: { ...values, updatedAt: new Date() } });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function reviewReferral(fd: FormData) {
  const admin = await requireAdmin("owner");
  const id = Number(fd.get("orderId"));
  const decision = fd.get("decision");
  if (!Number.isInteger(id)) return;
  const { approveAttribution, rejectAttribution } = await import("@/server/product-referrals");
  try {
    if (decision === "approve") await approveAttribution(id, admin.email);
    else if (decision === "reject") await rejectAttribution(id);
  } catch (e) {
    if (!(e instanceof Error && ["not_pending", "not_eligible"].includes(e.message))) throw e;
  }
  revalidatePath("/admin/referrals");
}

export async function markOrderReturned(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return { error: "طلب غير معروف" };
  const { markReturned } = await import("@/server/product-referrals");
  try {
    await markReturned(id);
  } catch (e) {
    if (e instanceof Error && e.message === "not_delivered") return { error: "المرتجع بيتسجل بعد التسليم بس. لو الطلب ما اتسلمش، الغيه." };
    throw e;
  }
  revalidatePath(`/admin/orders/${id}`);
  return { ok: true };
}

export async function toggleReferralLink(fd: FormData) {
  await requireAdmin("owner");
  const id = Number(fd.get("linkId"));
  const status = fd.get("status") === "paused" ? "paused" : "active";
  if (!Number.isInteger(id)) return;
  const { setLinkStatus } = await import("@/server/product-referrals");
  await setLinkStatus(id, status);
  revalidatePath("/admin/referrals");
}

export async function decideWithdrawal(fd: FormData) {
  const admin = await requireAdmin("owner");
  const id = Number(fd.get("withdrawalId"));
  const decision = fd.get("decision");
  if (!Number.isInteger(id)) return;
  const { markWithdrawalPaid, rejectWithdrawal } = await import("@/server/product-referrals");
  try {
    if (decision === "paid") await markWithdrawalPaid(id, str(fd, "reference", 80) || null, admin.email);
    else if (decision === "reject") await rejectWithdrawal(id, admin.email);
  } catch (e) {
    if (!(e instanceof Error && e.message === "not_pending")) throw e;
  }
  revalidatePath("/admin/referrals");
}
