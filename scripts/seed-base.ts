/**
 * Base data every store needs: the 3 categories from the brief, Egypt's governorates
 * (shipping fees left empty for the owner to set), default settings and content pages.
 * Safe to run more than once: existing rows are kept.
 */
import { sql } from "drizzle-orm";
import { db, pool, schema } from "./db";
import { GOVERNORATES } from "../src/lib/egypt";
import { DEFAULT_PAGES } from "../src/content/default-pages";
import { DEFAULT_SETTINGS } from "../src/lib/settings-defaults";

async function main() {
  await db
    .insert(schema.categories)
    .values([
      { slug: "t-shirts", nameAr: "تيشيرتات", nameEn: "T-Shirts", sort: 1 },
      { slug: "hoodies-sweatshirts", nameAr: "هوديز وسويتشيرتات", nameEn: "Hoodies & Sweatshirts", sort: 2 },
      { slug: "shirts", nameAr: "قمصان", nameEn: "Shirts", sort: 3 },
    ])
    .onConflictDoNothing();

  await db
    .insert(schema.shippingZones)
    .values(GOVERNORATES.map((g, i) => ({ code: g.code, nameAr: g.ar, nameEn: g.en, sort: i, fee: null })))
    .onConflictDoNothing();

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db.insert(schema.settings).values({ key, value }).onConflictDoNothing();
  }

  await db.insert(schema.contentPages).values(DEFAULT_PAGES).onConflictDoNothing();

  const [{ count }] = await db.execute<{ count: number }>(sql`select count(*)::int as count from categories`).then((r) => r.rows);
  console.log(`Base data ready (${count} categories, ${GOVERNORATES.length} governorates).`);
  await pool.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
