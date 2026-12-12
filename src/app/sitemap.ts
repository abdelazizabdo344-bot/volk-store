import type { MetadataRoute } from "next";
import { getCategories, getSitemapProducts } from "@/server/catalog";

export const dynamic = "force-dynamic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const PAGES = ["", "/shop", "/about", "/contact", "/faq", "/shipping-policy", "/returns", "/privacy", "/terms", "/track"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, cats] = await Promise.all([getSitemapProducts(), getCategories()]);
  const both = (path: string, lastModified?: Date) =>
    (["ar", "en"] as const).map((l) => ({
      url: `${SITE}/${l}${path}`,
      lastModified,
      alternates: { languages: { ar: `${SITE}/ar${path}`, en: `${SITE}/en${path}` } },
    }));
  return [
    ...PAGES.flatMap((p) => both(p)),
    ...cats.flatMap((c) => both(`/shop?category=${c.slug}`)),
    ...products.flatMap((p) => both(`/product/${p.slug}`, p.updatedAt)),
  ];
}
