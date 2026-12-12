import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Prose } from "@/components/store/Prose";
import type { Locale } from "@/lib/i18n";
import { getContentPage } from "@/server/settings";

type P = { params: Promise<{ locale: Locale; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = await getContentPage(slug);
  if (!page) return {};
  return { title: locale === "ar" ? page.titleAr : page.titleEn, alternates: { canonical: `/${locale}/${slug}` } };
}

export default async function ContentPage({ params }: P) {
  const { locale, slug } = await params;
  const page = await getContentPage(slug);
  if (!page) notFound();
  return (
    <article className="container-x max-w-3xl pt-12">
      <h1 className="display text-5xl sm:text-7xl">{locale === "ar" ? page.titleAr : page.titleEn}</h1>
      <div className="mt-10"><Prose text={locale === "ar" ? page.bodyAr : page.bodyEn} /></div>
    </article>
  );
}
