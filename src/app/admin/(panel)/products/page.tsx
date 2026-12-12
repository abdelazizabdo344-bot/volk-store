import { asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import Link from "next/link";
import { db, schema } from "@/lib/db";
import { formatEGP } from "@/lib/i18n";
import { requireAdmin } from "@/server/auth";

export const metadata = { title: "المنتجات" };
const STATUS: Record<string, string> = { active: "منشور", draft: "مسودة", archived: "مؤرشف" };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; deleted?: string; archived?: string }> }) {
  await requireAdmin();
  const { q, deleted, archived } = await searchParams;
  const like = q ? `%${q.trim().slice(0, 60).replace(/[%_\\]/g, (m) => `\\${m}`)}%` : null;
  const rows = await db
    .select({
      id: schema.products.id,
      nameAr: schema.products.nameAr,
      price: schema.products.price,
      status: schema.products.status,
      isTest: schema.products.isTest,
      stock: sql<number>`coalesce((select sum(stock)::int from variants v where v.product_id = ${schema.products.id}), 0)`,
      image: sql<string | null>`(select url from product_images i where i.product_id = ${schema.products.id} order by sort, id limit 1)`,
      category: schema.categories.nameAr,
    })
    .from(schema.products)
    .innerJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
    .where(like ? or(ilike(schema.products.nameAr, like), ilike(schema.products.nameEn, like)) : undefined)
    .orderBy(asc(sql`case ${schema.products.status} when 'active' then 0 when 'draft' then 1 else 2 end`), desc(schema.products.createdAt))
    .limit(300);
  return (
    <div>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="display text-4xl">المنتجات</h1>
        <Link href="/admin/products/new" className="btn btn-solid">+ منتج جديد</Link>
      </div>
      {deleted ? <p className="mt-4 text-sm font-semibold" role="status">✓ المنتج اتمسح.</p> : null}
      {archived ? <p className="mt-4 text-sm font-semibold" role="status">✓ المنتج عليه طلبات قديمة، فاتأرشف (اتشال من المتجر) بدل ما يتمسح.</p> : null}
      <form className="mt-6 max-w-sm"><input name="q" defaultValue={q} placeholder="دوّر باسم المنتج" className="field" aria-label="بحث" /></form>
      {rows.length === 0 ? (
        <p className="mt-10 text-mute">{q ? "مفيش نتايج." : "لسه مفيش منتجات. ابدأ بأول منتج."}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {rows.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 py-3 hover:bg-bone/60">
                <div className="w-12 aspect-[3/4] bg-bone overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image ? <img src={p.image} alt="" className="size-full object-cover" /> : null}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{p.nameAr} {p.isTest ? <span className="text-xs bg-danger text-paper px-1.5 ms-1">تجربة</span> : null}</p>
                  <p className="text-xs text-mute">{p.category} · {STATUS[p.status]}</p>
                </div>
                <div className="text-end text-sm">
                  <p className="num">{formatEGP(p.price, "ar")}</p>
                  <p className={`text-xs ${p.stock === 0 ? "text-danger" : "text-mute"}`}>{p.stock === 0 ? "نفد" : `مخزون ${p.stock}`}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
