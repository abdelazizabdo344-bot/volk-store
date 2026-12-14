import Link from "next/link";
import { IconArrow } from "@/components/Icons";
import { Logo, Monogram, Metal } from "@/components/Logo";
import { ProductCard } from "@/components/store/ProductCard";
import { Newsletter } from "@/components/store/Newsletter";
import { TrustStrip } from "@/components/store/TrustStrip";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { getBestSellers, getCategoryCovers, getNewArrivals, type ProductCardData } from "@/server/catalog";
import { getSettings } from "@/server/settings";

export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getDict(locale);
  const [settings, arrivals, best, cats] = await Promise.all([getSettings(), getNewArrivals(8), getBestSellers(8), getCategoryCovers()]);
  const h = settings.home;
  const title = locale === "ar" ? h.heroTitleAr : h.heroTitleEn;
  const subtitle = locale === "ar" ? h.heroSubtitleAr : h.heroSubtitleEn;
  const hasMedia = Boolean(h.heroVideo || h.heroImage);

  return (
    <>
      {/* ---------------- HERO ---------------- */}
      <section className="vh relative bg-ink text-paper on-dark overflow-hidden min-h-[calc(100svh-4rem)] flex flex-col">
        {hasMedia ? (
          <div className="vh-media absolute inset-0 bg-ink">
            {h.heroVideo ? (
              <video className="size-full object-cover" src={h.heroVideo} poster={h.heroImage || undefined} autoPlay muted loop playsInline aria-hidden="true" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <picture>
                <img src={h.heroImage === "/hero/volk-fabric-hero.webp" ? "/hero/volk-hero-mobile.webp" : h.heroImage} alt="" className="vh-img w-full h-[74%] lg:h-full object-cover object-[95%_50%] lg:object-center" fetchPriority="high" />
              </picture>
            )}
            <div className="vh-shade absolute inset-0 bg-gradient-to-t from-ink from-30% via-ink/40 via-45% to-transparent lg:from-ink lg:from-0% lg:via-ink/40 lg:via-50%" />
            <div className="absolute inset-0 hidden lg:block bg-gradient-to-r from-ink/90 via-ink/40 via-40% to-transparent to-65%" />
          </div>
        ) : (
          <div aria-hidden="true" className="absolute inset-0 grid place-items-center pointer-events-none">
            <Logo flat className="wordmark-sweep w-[112%] max-w-none h-auto text-paper/[0.07]" />
          </div>
        )}
        <div className="relative container-x flex-1 flex flex-col justify-end pb-12 sm:pb-16 pt-24">
          <div className={hasMedia ? "hero-enter max-w-4xl lg:max-w-[min(44rem,52%)] lg:rtl:ms-auto" : "hero-enter max-w-4xl"}>
            <h1 className={hasMedia ? "display text-[clamp(3rem,11vw,9.5rem)] lg:text-[clamp(3.5rem,6.5vw,7rem)]" : "display text-[clamp(3rem,11vw,9.5rem)]"}>{title}</h1>
            <HeroSwoosh />
            <p className="mt-6 max-w-xl text-base sm:text-lg text-paper/75 leading-relaxed">{subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${locale}/shop`} className="btn btn-light min-w-44">
                {t.home.shopNow} <IconArrow />
              </Link>
            </div>
          </div>
        </div>
        <div className="vh-lock" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/vk-mark.webp" alt="" className="vh-vk" width={160} height={143} />
          <div className="vh-lock-row"><span /><b className="vk-metal">VOLK</b><span /></div>
          <p>{t.heroTagline}</p>
        </div>
      </section>

      {/* ---------------- TRUST ---------------- */}
      <TrustStrip locale={locale} cod={settings.payments.cod} />

      {/* ---------------- NEW ARRIVALS ---------------- */}
      <section className="container-x py-20 sm:py-28">
        <SectionHead title={t.home.newArrivals} href={`/${locale}/shop?sort=newest`} cta={t.home.viewAll} />
        {arrivals.length ? (
          <ProductGrid items={arrivals} locale={locale} />
        ) : (
          <div data-reveal className="border border-line grid md:grid-cols-[1fr_1.2fr] items-stretch">
            <div className="bg-ink text-paper grid place-items-center aspect-[4/3] md:aspect-auto p-10">
              <Monogram className="size-24 text-paper/80" />
            </div>
            <div className="p-8 sm:p-14 flex flex-col justify-center">
              <h3 className="display text-4xl sm:text-6xl">{t.home.emptyTitle}</h3>
              <p className="mt-4 text-mute max-w-md leading-relaxed">{t.home.emptyBody}</p>
            </div>
          </div>
        )}
      </section>

      {/* ---------------- CATEGORIES ---------------- */}
      <section className="bg-bone py-20 sm:py-28">
        <div className="container-x">
          <SectionHead title={t.home.categories} />
          <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
            {cats.map((c, i) => (
              <Link
                key={c.slug}
                href={`/${locale}/shop?category=${c.slug}`}
                data-reveal
                style={{ ["--i" as string]: i }}
                className="card group relative block aspect-[4/5] md:aspect-[3/4] overflow-hidden bg-ink text-paper on-dark"
              >
                {c.cover ? (
                  <div className="card-media absolute inset-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.cover} alt="" loading="lazy" className="primary size-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent" />
                  </div>
                ) : (
                  <span aria-hidden="true" className="absolute -bottom-6 -end-4 latin-display text-[9rem] leading-none text-paper/[0.06] select-none">
                    0{i + 1}
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex items-end justify-between gap-4">
                  <div>
                    <p className="eyebrow text-paper/60 num">
                      {c.count.toLocaleString(locale === "ar" ? "ar-EG" : "en")} {t.home.items}
                    </p>
                    <h3 className="display text-4xl sm:text-5xl mt-2">{locale === "ar" ? c.nameAr : c.nameEn}</h3>
                  </div>
                  <span className="grid place-items-center size-12 border border-paper/40 group-hover:bg-paper group-hover:text-ink transition-colors shrink-0">
                    <IconArrow />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- BEST SELLERS (only from real sales) ---------------- */}
      {best.length ? (
        <section className="container-x py-20 sm:py-28">
          <SectionHead title={t.home.bestSellers} href={`/${locale}/shop`} cta={t.home.viewAll} />
          <ProductGrid items={best} locale={locale} />
        </section>
      ) : null}

      {/* ---------------- EDITORIAL ---------------- */}
      {h.editorialImages.length ? (
        <section className="bg-ink text-paper on-dark py-20 sm:py-28">
          <div className="container-x">
            <p className="eyebrow text-paper/50">{t.home.editorial}</p>
            <div className="mt-8 grid grid-cols-2 md:grid-cols-12 gap-3 sm:gap-4">
              {h.editorialImages.slice(0, 5).map((src, i) => (
                <div
                  key={src}
                  data-reveal
                  style={{ ["--i" as string]: i }}
                  className={`card overflow-hidden bg-ink-2 ${
                    ["col-span-2 md:col-span-7 aspect-[4/5] md:row-span-2", "md:col-span-5 aspect-[4/5]", "md:col-span-5 aspect-[4/5]", "md:col-span-6 aspect-[4/5]", "md:col-span-6 aspect-[4/5]"][i]
                  }`}
                >
                  <div className="card-media size-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" loading="lazy" className="primary size-full object-cover" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------- BRAND ---------------- */}
      <section className="vbg on-dark">
        <video className="vbg-v vbg-wide" src="/brand/logo-wide.mp4" poster="/brand/logo-wide-poster.webp" autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
        <video className="vbg-v vbg-tall" src="/brand/logo-loop.mp4" poster="/brand/logo-loop-poster.webp" autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
        <div className="vbg-shade" />
        <div className="container-x vbg-in" data-reveal>
          <div className="vb-text">
            <h2 className="display text-[clamp(2.6rem,7vw,6.5rem)]">{t.home.aboutTitle}</h2>
            <div>
              <p className="text-lg leading-relaxed text-ink/80"><Metal text={t.home.aboutBody} /></p>
              <Link href={`/${locale}/about`} className="mt-6 inline-flex items-center gap-2 font-semibold link-draw">
                <Metal text={t.home.aboutLink} /> <IconArrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {settings.newsletter.enabled ? <Newsletter locale={locale} /> : null}
    </>
  );
}

function SectionHead({ title, href, cta }: { title: string; href?: string; cta?: string }) {
  return (
    <div className="flex items-end justify-between gap-6 mb-8 sm:mb-10" data-reveal>
      <h2 className="display text-4xl sm:text-6xl">{title}</h2>
      {href ? (
        <Link href={href} className="shrink-0 inline-flex items-center gap-2 text-sm font-semibold link-draw pb-1">
          {cta} <IconArrow className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

function ProductGrid({ items, locale }: { items: ProductCardData[]; locale: Locale }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-4">
      {items.map((p, i) => (
        <ProductCard key={p.id} p={p} locale={locale} index={i} />
      ))}
    </div>
  );
}

function HeroSwoosh() {
  return (
    <svg className="vh-swoosh" viewBox="0 0 420 26" aria-hidden="true">
      <defs>
        <linearGradient id="vsw" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset=".18" stopColor="#cfcfcf" />
          <stop offset=".55" stopColor="#ffffff" />
          <stop offset="1" stopColor="#8a8a8a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M2 20C110 6 300 1 418 9C300 7 120 12 2 20Z" fill="url(#vsw)" />
    </svg>
  );
}
