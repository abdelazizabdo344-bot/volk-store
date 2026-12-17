import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import "../globals.css";
import { CartDrawer } from "@/components/store/Cart";
import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { Intro } from "@/components/store/Intro";
import { RevealObserver } from "@/components/store/Reveal";
import { StoreProvider } from "@/components/store/StoreProvider";
import { dirOf, isLocale } from "@/lib/i18n";
import { getCategories } from "@/server/catalog";
import { getSettings } from "@/server/settings";
import { THEME_BOOT } from "@/lib/theme";

export const dynamic = "force-dynamic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const ar = locale === "ar";
  return {
    metadataBase: new URL(SITE),
    title: { default: ar ? "VOLK | لوكال براند ملابس رجالي مصري – هوديز تقيلة" : "VOLK | Egyptian local brand – heavy hoodies & menswear", template: "%s | VOLK" },
    description: ar
      ? "VOLK لوكال براند ملابس رجالي مصري بستايل بسيط وجودة عالية: هوديز تقيلة وتيشيرتات. توصيل لكل مصر والدفع عند الاستلام."
      : "VOLK is an Egyptian local brand of menswear: heavy hoodies and tees, simple style, high quality. Delivery across Egypt, cash on delivery.",
    verification: { google: "nShFPVrWJO7bcs8I5L6zIuHYRtjEQ38hFAN5MzKE7Bo" },
    alternates: { canonical: `/${locale}`, languages: { ar: "/ar", en: "/en" } },
    icons: { icon: "/favicon.svg" },
    openGraph: { siteName: "VOLK", locale: ar ? "ar_EG" : "en_EG", type: "website" },
  };
}

export const viewport: Viewport = { themeColor: "#0b0b0b", width: "device-width", initialScale: 1 };

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [categories, settings] = await Promise.all([getCategories(), getSettings()]);
  const cats = categories.map(({ slug, nameAr, nameEn }) => ({ slug, nameAr, nameEn }));
  const announcement = locale === "ar" ? settings.store.announcementAr : settings.store.announcementEn;

  return (
    <html lang={locale} dir={dirOf(locale)} suppressHydrationWarning>
      <body>
        {/* Reveal motion only hides content once we know scripts run, so the page never stays blank. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js');" + THEME_BOOT }} />
        <Intro />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[60] bg-ink text-paper px-4 py-2">
          {locale === "ar" ? "انتقل للمحتوى" : "Skip to content"}
        </a>
        <StoreProvider locale={locale}>
          <Suspense>
            <Header locale={locale} categories={cats} announcement={announcement} />
          </Suspense>
          <main id="main" className="page-fade">{children}</main>
          <Footer locale={locale} categories={cats} settings={settings} />
          <CartDrawer locale={locale} />
          <RevealObserver />
        </StoreProvider>
      </body>
    </html>
  );
}
