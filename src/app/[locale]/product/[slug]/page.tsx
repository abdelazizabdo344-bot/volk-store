import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductView } from "@/components/store/ProductView";
import { ShareEarnBox } from "@/components/store/ShareEarnBox";
import { getDict } from "@/lib/dictionaries";
import { tr, type Locale } from "@/lib/i18n";
import { cleanSizeChart } from "@/lib/size-chart";
import { getProductBySlug, getRelatedProducts } from "@/server/catalog";
import { getCustomer } from "@/server/auth";
import { getShippingZones } from "@/server/orders";
import { getProgram, recordClick } from "@/server/product-referrals";
import { getSettings } from "@/server/settings";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProductBySlug(decodeURIComponent(slug));
  if (!p) return {};
  const description = tr(p, "description", locale).slice(0, 160);
  return {
    title: tr(p, "name", locale),
    description,
    alternates: { canonical: `/${locale}/product/${p.slug}`, languages: { ar: `/ar/product/${p.slug}`, en: `/en/product/${p.slug}` } },
    openGraph: { title: tr(p, "name", locale), description, images: p.images[0] ? [{ url: p.images[0].url }] : [] },
  };
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ locale: Locale; slug: string }>; searchParams: Promise<{ r?: string }> }) {
  const { locale, slug } = await params;
  const { r } = await searchParams;
  const t = getDict(locale);
  const p = await getProductBySlug(decodeURIComponent(slug));
  if (!p) notFound();
  const [related, settings, program, me, zones] = await Promise.all([getRelatedProducts(p.id, p.categoryId), getSettings(), getProgram(p.id), getCustomer(), getShippingZones()]);
  if (r) await recordClick(r, p.id);
  let shareEarn: React.ReactNode = null;
  const fees = zones.map((z) => z.fee!).filter((f) => f >= 0);
  // The gift's shipping must be clear before anyone shares, so the box needs real fees when the customer pays it.
  if (program?.live && program.program && (program.program.giftShippingPayer === "brand" || fees.length > 0)) {
    const pr = program.program;
    const hasLink = me ? !!(await db.query.referralLinks.findFirst({ where: and(eq(schema.referralLinks.customerId, me.id), eq(schema.referralLinks.productId, p.id)), columns: { id: true } })) : false;
    shareEarn = (
      <ShareEarnBox
        locale={locale}
        productId={p.id}
        name={tr(p, "name", locale)}
        credit={pr.creditPerOrder!}
        ordersForGift={pr.ordersForGift!}
        shipping={pr.giftShippingPayer === "brand" ? null : { min: Math.min(...fees), max: Math.max(...fees) }}
        hasLink={hasLink}
        cashOut={settings.productReferral.creditCashable ? { min: settings.productReferral.minWithdrawal } : null}
      />
    );
  }
  const url = `${SITE}/${locale}/product/${p.slug}`;
  const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: tr(p, "name", locale),
    description: tr(p, "description", locale),
    image: p.images.map((i) => new URL(i.url, SITE).toString()),
    brand: { "@type": "Brand", name: "VOLK" },
    offers: {
      "@type": "Offer",
      priceCurrency: "EGP",
      price: p.price,
      availability: totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container-x pt-6">
        <nav className="text-sm text-mute" aria-label="breadcrumb">
          <Link href={`/${locale}`} className="hover:text-ink">{t.common.home}</Link>
          <span className="mx-2">/</span>
          <Link href={`/${locale}/shop?category=${p.category.slug}`} className="hover:text-ink">{tr(p.category, "name", locale)}</Link>
        </nav>
      </div>
      <ProductView
        locale={locale}
        whatsappNumber={settings.store.whatsappNumber}
        cod={settings.payments.cod}
        url={url}
        shareEarn={shareEarn}
        product={{
          id: p.id,
          slug: p.slug,
          nameAr: p.nameAr,
          nameEn: p.nameEn,
          description: tr(p, "description", locale),
          materials: tr(p, "materials", locale),
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          sizeChart: cleanSizeChart(p.sizeChart, [...new Set(p.variants.map((v) => v.size))]),
          modelHeight: p.modelHeight,
          modelSize: p.modelSize,
          images: p.images.map((i) => ({ id: i.id, url: i.url, width: i.width, height: i.height, colorKey: i.colorKey })),
          variants: p.variants.map((v) => ({
            id: v.id,
            size: v.size,
            colorKey: v.colorKey,
            colorNameAr: v.colorNameAr,
            colorNameEn: v.colorNameEn,
            colorHex: v.colorHex,
            stock: v.stock,
          })),
        }}
      />
      {related.length ? (
        <section className="container-x pt-20">
          <h2 className="display text-4xl sm:text-5xl mb-8" data-reveal>{t.product.related}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-4">
            {related.map((r, i) => (
              <ProductCard key={r.id} p={r} locale={locale} index={i} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
