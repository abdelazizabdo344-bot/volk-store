import "server-only";
import { and, asc, desc, eq, exists, gte, ilike, inArray, lte, or, sql, ne, type SQL } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const { products, variants, productImages, categories } = schema;

export const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];
export const sortSizes = (a: string, b: string) => {
  const ia = SIZE_ORDER.indexOf(a);
  const ib = SIZE_ORDER.indexOf(b);
  if (ia === -1 && ib === -1) return a.localeCompare(b, undefined, { numeric: true });
  return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
};

export type ShopQuery = {
  category?: string;
  q?: string;
  min?: number;
  max?: number;
  sizes?: string[];
  colors?: string[];
  inStock?: boolean;
  sort?: "newest" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
};

export type ProductCardData = {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  price: number;
  compareAtPrice: number | null;
  categorySlug: string;
  images: { url: string; width: number | null; height: number | null }[];
  colors: { key: string; hex: string; nameAr: string; nameEn: string }[];
  stock: number;
  createdAt: Date;
};

export async function getCategories() {
  return db.select().from(categories).orderBy(asc(categories.sort));
}

async function hydrateCards(rows: { id: number; slug: string; nameAr: string; nameEn: string; price: number; compareAtPrice: number | null; categoryId: number; createdAt: Date }[]): Promise<ProductCardData[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [imgs, vars, cats] = await Promise.all([
    db.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.sort), asc(productImages.id)),
    db.select().from(variants).where(inArray(variants.productId, ids)),
    getCategories(),
  ]);
  return rows.map((r) => {
    const pv = vars.filter((v) => v.productId === r.id);
    const colors = new Map<string, ProductCardData["colors"][number]>();
    for (const v of pv) if (!colors.has(v.colorKey)) colors.set(v.colorKey, { key: v.colorKey, hex: v.colorHex, nameAr: v.colorNameAr, nameEn: v.colorNameEn });
    return {
      id: r.id,
      slug: r.slug,
      nameAr: r.nameAr,
      nameEn: r.nameEn,
      price: r.price,
      compareAtPrice: r.compareAtPrice,
      categorySlug: cats.find((c) => c.id === r.categoryId)?.slug ?? "",
      images: imgs.filter((i) => i.productId === r.id).slice(0, 2).map((i) => ({ url: i.url, width: i.width, height: i.height })),
      colors: [...colors.values()],
      stock: pv.reduce((s, v) => s + v.stock, 0),
      createdAt: r.createdAt,
    };
  });
}

const cardColumns = {
  id: products.id,
  slug: products.slug,
  nameAr: products.nameAr,
  nameEn: products.nameEn,
  price: products.price,
  compareAtPrice: products.compareAtPrice,
  categoryId: products.categoryId,
  createdAt: products.createdAt,
};

export async function searchProducts(query: ShopQuery) {
  const limit = Math.min(Math.max(query.limit ?? 24, 1), 60);
  const page = Math.max(query.page ?? 1, 1);
  const where: SQL[] = [eq(products.status, "active")];

  if (query.category) {
    const cat = await db.query.categories.findFirst({ where: eq(categories.slug, query.category) });
    if (!cat) return { items: [], total: 0, page, pages: 0 };
    where.push(eq(products.categoryId, cat.id));
  }
  const q = query.q?.trim().slice(0, 80);
  if (q) {
    const terms = q.split(/\s+/).filter(Boolean).slice(0, 5);
    for (const term of terms) {
      const like = `%${term.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
      where.push(
        or(
          ilike(products.nameAr, like),
          ilike(products.nameEn, like),
          ilike(products.descriptionAr, like),
          ilike(products.descriptionEn, like),
          exists(
            db.select({ one: sql`1` }).from(variants).where(
              and(eq(variants.productId, products.id), or(ilike(variants.colorNameAr, like), ilike(variants.colorNameEn, like))),
            ),
          ),
          exists(
            db.select({ one: sql`1` }).from(categories).where(
              and(eq(categories.id, products.categoryId), or(ilike(categories.nameAr, like), ilike(categories.nameEn, like))),
            ),
          ),
        )!,
      );
    }
  }
  if (query.min !== undefined && Number.isFinite(query.min)) where.push(gte(products.price, query.min));
  if (query.max !== undefined && Number.isFinite(query.max)) where.push(lte(products.price, query.max));

  const variantConds: SQL[] = [eq(variants.productId, products.id)];
  if (query.sizes?.length) variantConds.push(inArray(variants.size, query.sizes));
  if (query.colors?.length) variantConds.push(inArray(variants.colorKey, query.colors));
  if (query.inStock) variantConds.push(sql`${variants.stock} > 0`);
  if (variantConds.length > 1) where.push(exists(db.select({ one: sql`1` }).from(variants).where(and(...variantConds))));

  const order =
    query.sort === "price_asc" ? [asc(products.price), desc(products.id)]
    : query.sort === "price_desc" ? [desc(products.price), desc(products.id)]
    : [desc(products.createdAt), desc(products.id)];

  const cond = and(...where);
  const [rows, [{ total }]] = await Promise.all([
    db.select(cardColumns).from(products).where(cond).orderBy(...order).limit(limit).offset((page - 1) * limit),
    db.select({ total: sql<number>`count(*)::int` }).from(products).where(cond),
  ]);
  return { items: await hydrateCards(rows), total, page, pages: Math.ceil(total / limit) };
}

export async function getShopFacets() {
  const [sizes, colors, price] = await Promise.all([
    db.selectDistinct({ size: variants.size }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(eq(products.status, "active")),
    db
      .selectDistinct({ key: variants.colorKey, hex: variants.colorHex, nameAr: variants.colorNameAr, nameEn: variants.colorNameEn })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(eq(products.status, "active")),
    db.select({ min: sql<number | null>`min(${products.price})`, max: sql<number | null>`max(${products.price})` }).from(products).where(eq(products.status, "active")),
  ]);
  const uniqColors = new Map<string, (typeof colors)[number]>();
  for (const c of colors) if (!uniqColors.has(c.key)) uniqColors.set(c.key, c);
  return {
    sizes: sizes.map((s) => s.size).sort(sortSizes),
    colors: [...uniqColors.values()],
    priceMin: price[0]?.min ?? null,
    priceMax: price[0]?.max ?? null,
  };
}

export async function getNewArrivals(limit = 8) {
  return (await searchProducts({ sort: "newest", limit })).items;
}

/** Best sellers from real delivered/confirmed orders only. Empty when there are no sales yet. */
export async function getBestSellers(limit = 8) {
  const rows = await db.execute<{ product_id: number; sold: number }>(sql`
    select oi.product_id, sum(oi.quantity)::int as sold
    from order_items oi
    join orders o on o.id = oi.order_id
    join products p on p.id = oi.product_id
    where o.status <> 'cancelled' and o.is_test = false and p.status = 'active'
    group by oi.product_id
    having sum(oi.quantity) > 0
    order by sold desc
    limit ${limit}`);
  const ids = rows.rows.map((r) => r.product_id);
  if (ids.length < 3) return []; // not enough real sales to call anything a best seller
  const prods = await db.select(cardColumns).from(products).where(inArray(products.id, ids));
  const cards = await hydrateCards(prods);
  return ids.map((id) => cards.find((c) => c.id === id)!).filter(Boolean);
}

export async function getProductBySlug(slug: string) {
  const p = await db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.status, "active")),
    with: {
      category: true,
      images: { orderBy: [asc(productImages.sort), asc(productImages.id)] },
      variants: true,
    },
  });
  if (!p) return null;
  return { ...p, variants: [...p.variants].sort((a, b) => sortSizes(a.size, b.size)) };
}

export async function getRelatedProducts(productId: number, categoryId: number, limit = 4) {
  const rows = await db
    .select(cardColumns)
    .from(products)
    .where(and(eq(products.status, "active"), eq(products.categoryId, categoryId), ne(products.id, productId)))
    .orderBy(desc(products.createdAt))
    .limit(limit);
  let out = rows;
  if (out.length < limit) {
    const more = await db
      .select(cardColumns)
      .from(products)
      .where(and(eq(products.status, "active"), ne(products.categoryId, categoryId)))
      .orderBy(desc(products.createdAt))
      .limit(limit - out.length);
    out = [...out, ...more];
  }
  return hydrateCards(out);
}

export async function getCategoryCovers() {
  const cats = await getCategories();
  const counts = await db
    .select({ categoryId: products.categoryId, n: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.status, "active"))
    .groupBy(products.categoryId);
  const covers = await db.execute<{ category_id: number; url: string }>(sql`
    select distinct on (p.category_id) p.category_id, i.url
    from products p join product_images i on i.product_id = p.id
    where p.status = 'active'
    order by p.category_id, (i.kind = 'model') desc, p.created_at desc, i.sort`);
  return cats.map((c) => ({
    ...c,
    count: counts.find((x) => x.categoryId === c.id)?.n ?? 0,
    cover: c.imageUrl || covers.rows.find((r) => r.category_id === c.id)?.url || null,
  }));
}

export async function getProductCardsByIds(ids: number[]) {
  const clean = [...new Set(ids.filter((n) => Number.isInteger(n) && n > 0))].slice(0, 60);
  if (!clean.length) return [];
  const rows = await db.select(cardColumns).from(products).where(and(eq(products.status, "active"), inArray(products.id, clean)));
  const cards = await hydrateCards(rows);
  return clean.map((id) => cards.find((c) => c.id === id)).filter((c): c is ProductCardData => !!c);
}

export async function getSitemapProducts() {
  return db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.status, "active"));
}
