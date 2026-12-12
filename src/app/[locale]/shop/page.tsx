import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/store/ProductCard";
import { ShopControls } from "@/components/store/ShopControls";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { getCategories, getShopFacets, searchProducts, type ShopQuery } from "@/server/catalog";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => (v ? (Array.isArray(v) ? v : v.split(",")).filter(Boolean).slice(0, 12) : []);
const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export async function generateMetadata({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<SP> }): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === one(sp.category));
  const t = getDict(locale);
  const title = cat ? (locale === "ar" ? cat.nameAr : cat.nameEn) : t.shop.title;
  return { title, alternates: { canonical: `/${locale}/shop${cat ? `?category=${cat.slug}` : ""}` } };
}

export default async function ShopPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<SP> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = getDict(locale);
  const pages = Math.min(num(one(sp.page)) ?? 1, 20);
  const sortRaw = one(sp.sort);
  const query: ShopQuery = {
    category: one(sp.category) || undefined,
    q: one(sp.q) || undefined,
    min: num(one(sp.min)),
    max: num(one(sp.max)),
    sizes: many(sp.size),
    colors: many(sp.color),
    inStock: one(sp.stock) === "1",
    sort: sortRaw === "price_asc" || sortRaw === "price_desc" ? sortRaw : "newest",
    limit: 24 * pages,
  };
  const [result, facets, cats] = await Promise.all([searchProducts(query), getShopFacets(), getCategories()]);
  const cat = cats.find((c) => c.slug === query.category);
  const heading = cat ? (locale === "ar" ? cat.nameAr : cat.nameEn) : query.q ? `“${query.q}”` : t.shop.title;
  const anyFilter = Boolean(query.q || query.min || query.max || query.sizes?.length || query.colors?.length || query.inStock);
  const more = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (v === undefined ? [] : [[k, Array.isArray(v) ? v.join(",") : v]])));
  more.set("page", String(pages + 1));

  return (
    <div className="container-x pt-8 sm:pt-12 pb-10">
      <nav className="text-sm text-mute mb-4" aria-label="breadcrumb">
        <Link href={`/${locale}`} className="hover:text-ink">{t.common.home}</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{heading}</span>
      </nav>
      <h1 className="display text-5xl sm:text-7xl">{heading}</h1>

      <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        <Link href={`/${locale}/shop`} className="chip shrink-0" aria-pressed={!cat}>
          {t.shop.all}
        </Link>
        {cats.map((c) => (
          <Link key={c.slug} href={`/${locale}/shop?category=${c.slug}`} className="chip shrink-0" aria-pressed={cat?.slug === c.slug}>
            {locale === "ar" ? c.nameAr : c.nameEn}
          </Link>
        ))}
      </div>

      <ShopControls locale={locale} facets={facets} total={result.total} />

      {result.items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-lg text-mute">{anyFilter || cat ? t.shop.noResults : t.shop.noProducts}</p>
          {anyFilter ? (
            <Link href={`/${locale}/shop${cat ? `?category=${cat.slug}` : ""}`} className="btn btn-ghost mt-6">
              {t.shop.clear}
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-4">
            {result.items.map((p, i) => (
              <ProductCard key={p.id} p={p} locale={locale} index={i} priority={i < 4} />
            ))}
          </div>
          {result.items.length < result.total ? (
            <div className="mt-14 text-center">
              <Link href={`/${locale}/shop?${more}`} scroll={false} className="btn btn-ghost min-w-48">
                {t.shop.loadMore}
              </Link>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
