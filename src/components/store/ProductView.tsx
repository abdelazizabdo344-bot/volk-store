"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { IconCheck, IconClose, IconMinus, IconPlus, IconRuler, IconWhatsApp } from "@/components/Icons";
import { Monogram } from "@/components/Logo";
import { getDict } from "@/lib/dictionaries";
import { formatEGP, type Locale } from "@/lib/i18n";
import { MEASURE_LABELS, type SizeChart } from "@/lib/size-chart";
import { useStore } from "./StoreProvider";
import { TrustStrip } from "./TrustStrip";
import { WishButton } from "./WishButton";

type Variant = { id: number; size: string; colorKey: string; colorNameAr: string; colorNameEn: string; colorHex: string; stock: number };
type Img = { id: number; url: string; width: number | null; height: number | null; colorKey: string | null };
type Product = {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  description: string;
  materials: string;
  price: number;
  compareAtPrice: number | null;
  sizeChart: SizeChart | null;
  modelHeight: number | null;
  modelSize: string | null;
  images: Img[];
  variants: Variant[];
};

export function ProductView({ locale, product: p, whatsappNumber, cod, url, shareEarn }: { locale: Locale; product: Product; whatsappNumber: string; cod: boolean; url: string; shareEarn?: React.ReactNode }) {
  const t = getDict(locale);
  const router = useRouter();
  const { add, openDrawer, lines } = useStore();
  const name = locale === "ar" ? p.nameAr : p.nameEn;

  const colors = useMemo(() => {
    const m = new Map<string, Variant & { total: number }>();
    for (const v of p.variants) {
      const c = m.get(v.colorKey);
      if (c) c.total += v.stock;
      else m.set(v.colorKey, { ...v, total: v.stock });
    }
    return [...m.values()];
  }, [p.variants]);

  const [color, setColor] = useState(() => colors.find((c) => c.total > 0)?.colorKey ?? colors[0]?.colorKey ?? "");
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [active, setActive] = useState(0);
  const sizeRef = useRef<HTMLFieldSetElement>(null);
  const guideRef = useRef<HTMLDialogElement>(null);
  const buyRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const update = () => setBar(el.getBoundingClientRect().bottom < 0);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const hasModel = Boolean(p.modelHeight || p.modelSize);

  const sizes = p.variants.filter((v) => v.colorKey === color);
  const variant = sizes.find((v) => v.size === size) ?? null;
  const inCart = variant ? (lines.find((l) => l.variantId === variant.id)?.quantity ?? 0) : 0;
  const maxQty = variant ? Math.max(0, Math.min(variant.stock - inCart, 20)) : 20;
  const colorObj = colors.find((c) => c.colorKey === color);
  const colorName = colorObj ? (locale === "ar" ? colorObj.colorNameAr : colorObj.colorNameEn) : "";
  const allSoldOut = p.variants.every((v) => v.stock <= 0);

  const gallery = useMemo(() => {
    const own = p.images.filter((i) => i.colorKey === color);
    const shared = p.images.filter((i) => !i.colorKey);
    const list = own.length ? [...own, ...shared] : p.images;
    return list.length ? list : [];
  }, [p.images, color]);

  const requireVariant = () => {
    if (!variant) {
      setError(t.product.chooseSize);
      sizeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      return null;
    }
    if (variant.stock <= 0) {
      setError(t.product.soldOut);
      return null;
    }
    if (qty > maxQty) {
      setError(t.product.maxReached);
      return null;
    }
    setError(null);
    return variant;
  };

  const doAdd = () => {
    const v = requireVariant();
    if (!v) return false;
    add({
      variantId: v.id,
      quantity: qty,
      slug: p.slug,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      size: v.size,
      colorNameAr: v.colorNameAr,
      colorNameEn: v.colorNameEn,
      price: p.price,
      image: gallery[0]?.url ?? null,
      maxQty: v.stock,
    });
    return true;
  };

  const waHref = (() => {
    if (!whatsappNumber) return null;
    const msg = t.product.waMessage({
      name,
      color: colorName || "-",
      size: size ?? "-",
      qty,
      price: formatEGP(p.price * qty, locale),
      url,
    });
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
  })();

  return (
    <div className="container-x pt-4 grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-8 lg:gap-16">
      {/* -------- gallery -------- */}
      <div>
        <div className="lg:hidden -mx-4 sm:mx-0">
          <div
            className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
            onScroll={(e) => {
              const el = e.currentTarget;
              setActive(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
            }}
          >
            {(gallery.length ? gallery : [null]).map((img, i) => (
              <div key={img?.id ?? i} className="snap-center shrink-0 w-full aspect-[3/4] bg-bone relative">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img.url} alt={i === 0 ? name : ""} className="size-full object-cover" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} />
                ) : (
                  <div className="absolute inset-0 grid place-items-center text-ink/15">
                    <Monogram className="size-20" />
                  </div>
                )}
              </div>
            ))}
          </div>
          {gallery.length > 1 ? (
            <div className="flex justify-center gap-1.5 mt-3" aria-hidden="true">
              {gallery.map((g, i) => (
                <span key={g.id} className={`h-1 transition-all duration-500 ${i === active ? "w-6 bg-ink" : "w-2 bg-line"}`} />
              ))}
            </div>
          ) : null}
        </div>
        <div className="hidden lg:grid grid-cols-2 gap-3">
          {gallery.length ? (
            gallery.map((img, i) => (
              <div key={img.id} className={`bg-bone overflow-hidden ${i === 0 ? "col-span-2 aspect-[4/5]" : "aspect-[3/4]"}`} data-reveal style={{ ["--i" as string]: i }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={i === 0 ? name : ""} className="size-full object-cover hover:scale-[1.02] transition-transform duration-1000" loading={i < 2 ? "eager" : "lazy"} />
              </div>
            ))
          ) : (
            <div className="col-span-2 aspect-[4/5] bg-bone grid place-items-center text-ink/15">
              <Monogram className="size-24" />
            </div>
          )}
        </div>
      </div>

      {/* -------- purchase -------- */}
      <div className="lg:sticky lg:top-24 self-start pb-6">
        <div className="flex items-start justify-between gap-4">
          <h1 className="display text-4xl sm:text-5xl">{name}</h1>
          <WishButton productId={p.id} className="border border-line shrink-0" />
        </div>
        <p className="mt-4 text-2xl font-semibold num">
          {formatEGP(p.price, locale)}
          {p.compareAtPrice && p.compareAtPrice > p.price ? <s className="ms-3 text-lg text-mute font-normal">{formatEGP(p.compareAtPrice, locale)}</s> : null}
        </p>

        {colors.length ? (
          <fieldset className="mt-8">
            <legend className="text-sm font-semibold mb-3">
              {t.product.color}: <span className="font-normal text-mute">{colorName}</span>
            </legend>
            <div className="flex flex-wrap gap-2" role="radiogroup">
              {colors.map((c) => (
                <button
                  key={c.colorKey}
                  type="button"
                  role="radio"
                  aria-checked={c.colorKey === color}
                  aria-label={locale === "ar" ? c.colorNameAr : c.colorNameEn}
                  title={locale === "ar" ? c.colorNameAr : c.colorNameEn}
                  onClick={() => {
                    setColor(c.colorKey);
                    setSize(null);
                    setActive(0);
                    setError(null);
                  }}
                  className={`relative size-11 rounded-full p-1 border-2 transition-colors ${c.colorKey === color ? "border-ink" : "border-transparent hover:border-line"} ${c.total <= 0 ? "opacity-40" : ""}`}
                >
                  <span className="block size-full rounded-full ring-1 ring-ink/15" style={{ background: c.colorHex }} />
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}

        <fieldset className="mt-6" ref={sizeRef}>
          <legend className="text-sm font-semibold mb-3">{t.product.size}</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {sizes.map((v) => (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={v.size === size}
                disabled={v.stock <= 0}
                onClick={() => {
                  setSize(v.size);
                  setQty(1);
                  setError(null);
                }}
                className="chip num min-w-14"
              >
                {v.size}
              </button>
            ))}
          </div>
          {p.sizeChart || hasModel ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
              {p.sizeChart ? (
                <button type="button" onClick={() => guideRef.current?.showModal()} className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4" aria-haspopup="dialog">
                  <IconRuler className="size-4" /> {t.product.sizeGuide}
                </button>
              ) : null}
              {hasModel ? <span className="text-mute num">{t.product.modelWears(p.modelHeight, p.modelSize)}</span> : null}
            </div>
          ) : null}
          <p className="mt-3 text-sm min-h-5" aria-live="polite">
            {variant ? (
              variant.stock <= 0 ? (
                <span className="text-danger">{t.product.soldOut}</span>
              ) : variant.stock <= 5 ? (
                <span className="font-semibold">{t.product.onlyLeft(variant.stock)}</span>
              ) : (
                <span className="text-mute">{t.product.inStock}</span>
              )
            ) : null}
          </p>
        </fieldset>

        <div className="mt-4 flex items-center gap-4">
          <span className="text-sm font-semibold">{t.product.quantity}</span>
          <div className="inline-flex items-center border border-line">
            <button type="button" className="size-11 grid place-items-center disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="-">
              <IconMinus />
            </button>
            <span className="w-10 text-center font-semibold num" aria-live="polite">{qty}</span>
            <button type="button" className="size-11 grid place-items-center disabled:opacity-30" onClick={() => setQty((q) => Math.min(maxQty || 1, q + 1))} disabled={!!variant && qty >= maxQty} aria-label="+">
              <IconPlus />
            </button>
          </div>
        </div>

        {error ? <p className="mt-4 text-sm text-danger" role="alert">{error}</p> : null}

        <div className="mt-6 grid gap-3" ref={buyRef}>
          <button
            type="button"
            className="btn btn-solid w-full"
            disabled={allSoldOut}
            onClick={() => {
              if (doAdd()) {
                setAdded(true);
                setTimeout(() => setAdded(false), 1800);
                openDrawer();
              }
            }}
          >
            {allSoldOut ? t.product.soldOut : added ? (<><IconCheck /> {t.product.added}</>) : t.product.addToCart}
          </button>
          <button
            type="button"
            className="btn btn-ghost w-full"
            disabled={allSoldOut}
            onClick={() => {
              if (doAdd()) router.push(`/${locale}/checkout`);
            }}
          >
            {t.product.buyNow}
          </button>
          {waHref ? (
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn w-full border-line hover:border-ink">
              <IconWhatsApp /> {t.product.whatsapp}
            </a>
          ) : null}
        </div>

        <TrustStrip locale={locale} cod={cod} variant="compact" />
        {shareEarn}

        <div className="mt-10 divide-y divide-line border-y border-line">
          {p.description ? (
            <Detail title={t.product.description} open>
              <p className="whitespace-pre-line leading-relaxed text-ink/80">{p.description}</p>
            </Detail>
          ) : null}
          {p.materials ? (
            <Detail title={t.product.materials}>
              <p className="whitespace-pre-line leading-relaxed text-ink/80">{p.materials}</p>
            </Detail>
          ) : null}
          <Detail title={t.product.shipping}>
            <p className="leading-relaxed text-ink/80">{t.product.shippingBody}</p>
            <div className="mt-3 flex gap-4 text-sm font-semibold">
              <Link href={`/${locale}/shipping-policy`} className="underline underline-offset-4">{t.footer.shippingPolicy}</Link>
              <Link href={`/${locale}/returns`} className="underline underline-offset-4">{t.footer.returns}</Link>
            </div>
          </Detail>
        </div>
      </div>

      {/* sticky buy bar: shows once the main buttons scroll out of view */}
      <div className={`buy-bar${bar ? " is-on" : ""}`} aria-hidden={!bar}>
        <div className="container-x flex items-center gap-3 py-3">
          {gallery[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={gallery[0].url} alt="" className="size-12 object-cover bg-bone shrink-0" loading="lazy" />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight line-clamp-1">{name}</p>
            <p className="text-sm num">{formatEGP(p.price, locale)}</p>
          </div>
          <button
            type="button"
            className="btn btn-solid !min-h-11 shrink-0"
            tabIndex={bar ? 0 : -1}
            disabled={allSoldOut}
            onClick={() => {
              if (doAdd()) openDrawer();
            }}
          >
            {allSoldOut ? t.product.soldOut : t.product.addToCart}
          </button>
        </div>
      </div>

      {p.sizeChart ? (
        <dialog
          ref={guideRef}
          aria-labelledby="size-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
          className="size-sheet bg-paper text-ink p-0 w-full max-w-none sm:max-w-lg m-0 mt-auto sm:m-auto max-h-[85svh] backdrop:bg-ink/60"
        >
          <div className="p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <h2 id="size-guide-title" className="display text-3xl">{t.product.sizeGuideTitle}</h2>
              <button type="button" onClick={() => guideRef.current?.close()} className="size-10 -me-2 -mt-1 grid place-items-center" aria-label={t.product.close}>
                <IconClose />
              </button>
            </div>
            <p className="mt-2 text-sm text-mute">{t.product.sizeGuideUnit}</p>
            <div className="mt-5 overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
              <table className="w-full text-sm border-collapse num">
                <thead>
                  <tr className="border-b border-ink">
                    <th scope="col" className="py-2.5 pe-4 text-start font-semibold">{t.product.sizeCol}</th>
                    {p.sizeChart.measures.map((m) => (
                      <th key={m} scope="col" className="py-2.5 px-2 text-center font-semibold whitespace-nowrap">{MEASURE_LABELS[m][locale]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.sizeChart.rows.map((r) => (
                    <tr key={r.size} className={`border-b border-line ${r.size === size ? "bg-bone font-semibold" : ""}`} aria-current={r.size === size ? "true" : undefined}>
                      <th scope="row" className="py-2.5 pe-4 text-start font-semibold">{r.size}</th>
                      {r.values.map((v, i) => (
                        <td key={i} className="py-2.5 px-2 text-center">{typeof v === "number" ? v.toLocaleString(locale === "ar" ? "ar-EG" : "en") : "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hasModel ? <p className="mt-4 text-sm font-semibold num">{t.product.modelWears(p.modelHeight, p.modelSize)}</p> : null}
            <p className="mt-3 text-sm text-mute leading-relaxed">{t.product.sizeGuideTip}</p>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}

function Detail({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group py-4" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
        {title}
        <IconPlus className="size-4 transition-transform group-open:rotate-45" />
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}
