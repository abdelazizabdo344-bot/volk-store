import Link from "next/link";
import type { ProductCardData } from "@/server/catalog";
import { getDict } from "@/lib/dictionaries";
import { formatEGP, type Locale } from "@/lib/i18n";
import { Monogram } from "@/components/Logo";
import { WishButton } from "./WishButton";

export function ProductCard({ p, locale, index = 0, priority = false }: { p: ProductCardData; locale: Locale; index?: number; priority?: boolean }) {
  const t = getDict(locale);
  const name = locale === "ar" ? p.nameAr : p.nameEn;
  const [a, b] = p.images;
  const soldOut = p.stock <= 0;
  return (
    <article className="card group relative" data-reveal style={{ ["--i" as string]: index % 4 }}>
      <Link href={`/${locale}/product/${p.slug}`} className="block">
        <div className="card-media relative aspect-[3/4] overflow-hidden bg-bone">
          {a ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={a.url}
                alt={name}
                width={a.width ?? undefined}
                height={a.height ?? undefined}
                loading={priority ? "eager" : "lazy"}
                decoding="async"
                className={`primary absolute inset-0 size-full object-cover ${soldOut ? "opacity-60" : ""}`}
              />
              {b ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.url} alt="" loading="lazy" decoding="async" className="secondary absolute inset-0 size-full object-cover opacity-0" />
              ) : null}
            </>
          ) : (
            <div className="absolute inset-0 grid place-items-center text-ink/15">
              <Monogram className="size-16" />
            </div>
          )}
          {soldOut ? (
            <span className="absolute top-3 start-3 bg-paper text-ink px-2 py-1 eyebrow">{t.shop.soldOut}</span>
          ) : p.compareAtPrice && p.compareAtPrice > p.price ? (
            <span className="absolute top-3 start-3 bg-ink text-paper px-2 py-1 eyebrow num">
              -{Math.round((1 - p.price / p.compareAtPrice) * 100)}%
            </span>
          ) : null}
        </div>
        <div className="pt-3">
          <h3 className="text-[0.95rem] font-semibold leading-snug line-clamp-1">{name}</h3>
          <p className="mt-1 text-sm num">
            <span className="font-semibold">{formatEGP(p.price, locale)}</span>
            {p.compareAtPrice && p.compareAtPrice > p.price ? (
              <s className="ms-2 text-mute">{formatEGP(p.compareAtPrice, locale)}</s>
            ) : null}
          </p>
          {p.colors.length > 1 ? (
            <div className="mt-2 flex gap-1.5" aria-label={t.product.color}>
              {p.colors.slice(0, 5).map((c) => (
                <span key={c.key} title={locale === "ar" ? c.nameAr : c.nameEn} className="size-3 rounded-full ring-1 ring-ink/20" style={{ background: c.hex }} />
              ))}
            </div>
          ) : null}
        </div>
      </Link>
      <div className="absolute top-2 end-2">
        <WishButton productId={p.id} className="bg-paper/80 backdrop-blur-sm rounded-full" />
      </div>
    </article>
  );
}
