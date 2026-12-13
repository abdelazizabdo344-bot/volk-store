/**
 * TEST DATA ONLY. Adds clearly marked sample products (name starts with "TEST", is_test = true,
 * grey placeholder images that say TEST) so the store can be tried before real products exist.
 *   npm run test-data:add     add them (draft by default; pass --active to show them in the store)
 *   npm run test-data:clear   remove every test product, every order that contains one, and their images
 * Never run "add" on the live store.
 */
import { eq, inArray, or } from "drizzle-orm";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { db, pool, schema } from "./db";

const UPLOADS = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "storage", "uploads"));

async function placeholder(label: string, shade: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><rect width="100%" height="100%" fill="${shade}"/>
  <text x="50%" y="46%" font-family="Arial, sans-serif" font-size="120" font-weight="700" fill="#ffffff" fill-opacity="0.9" text-anchor="middle">TEST</text>
  <text x="50%" y="56%" font-family="Arial, sans-serif" font-size="44" fill="#ffffff" fill-opacity="0.8" text-anchor="middle">${label}</text></svg>`;
  const name = `test-${crypto.randomBytes(6).toString("hex")}.webp`;
  await fs.mkdir(path.join(UPLOADS, "products"), { recursive: true });
  await sharp(Buffer.from(svg)).webp({ quality: 70 }).toFile(path.join(UPLOADS, "products", name));
  return { url: `/uploads/products/${name}`, width: 900, height: 1200 };
}

const SAMPLES = [
  { slug: "test-heavy-tee", cat: "t-shirts", ar: "TEST تيشيرت تقيل", en: "TEST Heavy Tee", price: 450, colors: [["black", "أسود", "Black", "#111111"], ["white", "أبيض", "White", "#f2f2f2"]] },
  { slug: "test-boxy-tee", cat: "t-shirts", ar: "TEST تيشيرت بوكسي", en: "TEST Boxy Tee", price: 520, colors: [["black", "أسود", "Black", "#111111"]] },
  { slug: "test-core-hoodie", cat: "hoodies-sweatshirts", ar: "TEST هودي أساسي", en: "TEST Core Hoodie", price: 1150, colors: [["black", "أسود", "Black", "#111111"], ["grey", "رمادي", "Grey", "#7a7a7a"]] },
  { slug: "test-oxford-shirt", cat: "shirts", ar: "TEST قميص أكسفورد", en: "TEST Oxford Shirt", price: 890, colors: [["white", "أبيض", "White", "#f2f2f2"]] },
] as const;

async function add() {
  const active = process.argv.includes("--active");
  const cats = await db.select().from(schema.categories);
  for (const [n, s] of SAMPLES.entries()) {
    const exists = await db.query.products.findFirst({ where: eq(schema.products.slug, s.slug) });
    if (exists) continue;
    const cat = cats.find((c) => c.slug === s.cat);
    if (!cat) throw new Error("Run npm run db:seed first");
    const [p] = await db
      .insert(schema.products)
      .values({
        slug: s.slug, categoryId: cat.id, nameAr: s.ar, nameEn: s.en,
        descriptionAr: "منتج تجريبي للاختبار فقط.", descriptionEn: "Test product, for trying the store only.",
        materialsAr: "قطن ١٠٠٪ (تجربة)", materialsEn: "100% cotton (test)",
        price: s.price, status: active ? "active" : "draft", isTest: true,
        // Sample numbers so the size guide can be tried. Not VOLK's real measurements.
        sizeChart: {
          measures: ["chest", "length", "shoulder"],
          rows: [
            { size: "S", values: [52, 69, 46] },
            { size: "M", values: [55, 71, 48] },
            { size: "L", values: [58, 73, 50] },
            { size: "XL", values: [61, 75, 52] },
          ],
        },
        modelHeight: 180,
        modelSize: "L",
        createdAt: new Date(Date.now() - n * 60_000),
      })
      .returning();
    let sort = 0;
    for (const [key, , en, hex] of s.colors) {
      for (let i = 0; i < 2; i++) {
        const img = await placeholder(`${s.en.replace("TEST ", "")} / ${en}`, i ? "#3a3a3a" : "#5a5a5a");
        await db.insert(schema.productImages).values({ productId: p.id, ...img, kind: i ? "model" : "product", colorKey: key, sort: sort++ });
      }
    }
    await db.insert(schema.variants).values(
      s.colors.flatMap(([key, ar, en, hex]) =>
        ["S", "M", "L", "XL"].map((size, i) => ({ productId: p.id, size, colorKey: key, colorNameAr: ar, colorNameEn: en, colorHex: hex, stock: i === 3 ? 0 : 5 })),
      ),
    );
  }
  console.log(`Test products ready (${active ? "visible in the store" : "drafts"}). Remove with: npm run test-data:clear`);
}

async function clear() {
  const prods = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.isTest, true));
  const ids = prods.map((p) => p.id);
  const orderIds = (
    await db
      .selectDistinct({ id: schema.orders.id })
      .from(schema.orders)
      .leftJoin(schema.orderItems, eq(schema.orderItems.orderId, schema.orders.id))
      .where(ids.length ? or(eq(schema.orders.isTest, true), inArray(schema.orderItems.productId, ids)) : eq(schema.orders.isTest, true))
  ).map((o) => o.id);
  const imgs = ids.length ? await db.select({ url: schema.productImages.url }).from(schema.productImages).where(inArray(schema.productImages.productId, ids)) : [];
  await db.transaction(async (tx) => {
    if (orderIds.length) await tx.delete(schema.orders).where(inArray(schema.orders.id, orderIds));
    if (ids.length) await tx.delete(schema.products).where(inArray(schema.products.id, ids));
  });
  for (const i of imgs) {
    const name = path.basename(i.url);
    if (/^[a-z0-9-]+\.webp$/.test(name)) await fs.unlink(path.join(UPLOADS, "products", name)).catch(() => {});
  }
  console.log(`Removed ${ids.length} test products, ${orderIds.length} orders and ${imgs.length} images.`);
}

const cmd = process.argv[2];
(cmd === "add" ? add() : cmd === "clear" ? clear() : Promise.reject(new Error("Use: add | clear")))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
