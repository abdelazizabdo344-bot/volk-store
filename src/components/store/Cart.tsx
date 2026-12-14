"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconBag, IconClose, IconMinus, IconPlus } from "@/components/Icons";
import { getDict } from "@/lib/dictionaries";
import { formatEGP, type Locale } from "@/lib/i18n";
import { useStore, type CartLine } from "./StoreProvider";

export type ServerQuoteLine = {
  variantId: number;
  productId?: number;
  nameAr?: string;
  nameEn?: string;
  unitPrice: number;
  available: number;
  problem: null | "unavailable" | "insufficient_stock";
};

export type ServerQuote = {
  lines: ServerQuoteLine[];
  subtotal: number;
  shippingFee: number | null;
  total: number | null;
  discount?: { kind: "discount" | "referral"; code: string; amount: number } | null;
  codeError?: string | null;
  codeMinSubtotal?: number;
  creditAvailable?: number;
  creditUsed?: number;
  link?: { kind: "gift" | "credit"; productId: number; amount: number } | null;
  linkOffers?: { kind: "gift" | "credit"; productId: number; amount: number }[];
};

/** Re-checks the cart with the server: live prices, stock, discount codes and credit, never the browser's copy. */
export function useCartQuote(lines: CartLine[], zoneId?: number | null, extra: { code?: string; phone?: string; useCredit?: boolean; useLinkCredit?: boolean } = {}) {
  const [quote, setQuote] = useState<ServerQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const key =
    JSON.stringify(lines.map((l) => [l.variantId, l.quantity])) + `|${zoneId ?? ""}|${extra.code ?? ""}|${extra.phone ?? ""}|${extra.useCredit ? 1 : 0}|${extra.useLinkCredit ? 1 : 0}`;
  useEffect(() => {
    if (lines.length === 0) {
      setQuote(null);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch("/api/cart/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        zoneId: zoneId ?? null,
        ...(extra.code ? { code: extra.code } : {}),
        ...(extra.phone ? { phone: extra.phone } : {}),
        ...(extra.useCredit ? { useCredit: true } : {}),
        ...(extra.useLinkCredit ? { useLinkCredit: true } : {}),
      }),
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setQuote(d))
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { quote, loading };
}

export function CartLines({ locale, compact = false, quote }: { locale: Locale; compact?: boolean; quote: ReturnType<typeof useCartQuote>["quote"] }) {
  const t = getDict(locale);
  const { lines, setQty, remove } = useStore();
  return (
    <ul className="divide-y divide-line">
      {lines.map((l) => {
        const q = quote?.lines.find((x) => x.variantId === l.variantId);
        const price = q?.unitPrice || l.price;
        const max = q ? Math.max(q.available, 0) : l.maxQty;
        return (
          <li key={l.variantId} className="flex gap-4 py-4">
            <Link href={`/${locale}/product/${l.slug}`} className={`shrink-0 bg-bone ${compact ? "w-20" : "w-24 sm:w-28"} aspect-[3/4] overflow-hidden`}>
              {l.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.image} alt="" className="size-full object-cover" />
              ) : null}
            </Link>
            <div className="flex-1 min-w-0 flex flex-col">
              <div className="flex justify-between gap-3">
                <Link href={`/${locale}/product/${l.slug}`} className="font-semibold leading-snug line-clamp-2">
                  {locale === "ar" ? l.nameAr : l.nameEn}
                </Link>
                <p className="font-semibold num whitespace-nowrap">{formatEGP(price * l.quantity, locale)}</p>
              </div>
              <p className="text-sm text-mute mt-1">
                {locale === "ar" ? l.colorNameAr : l.colorNameEn} · <span className="num">{l.size}</span>
              </p>
              {q?.problem === "unavailable" ? (
                <p className="text-sm text-danger mt-1" role="alert">{t.cart.unavailable}</p>
              ) : q?.problem === "insufficient_stock" ? (
                <p className="text-sm text-danger mt-1" role="alert">{t.cart.onlyLeft(q.available)}</p>
              ) : null}
              <div className="mt-auto pt-3 flex items-center justify-between">
                <div className="inline-flex items-center border border-line">
                  <button
                    className="size-9 grid place-items-center disabled:opacity-30"
                    onClick={() => setQty(l.variantId, l.quantity - 1)}
                    disabled={l.quantity <= 1}
                    aria-label="-"
                  >
                    <IconMinus />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold num" aria-live="polite">{l.quantity}</span>
                  <button
                    className="size-9 grid place-items-center disabled:opacity-30"
                    onClick={() => setQty(l.variantId, l.quantity + 1)}
                    disabled={l.quantity >= Math.min(max, 20)}
                    aria-label="+"
                  >
                    <IconPlus />
                  </button>
                </div>
                <button className="text-sm text-mute underline underline-offset-4 hover:text-ink" onClick={() => remove(l.variantId)}>
                  {t.cart.remove}
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CartDrawer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { lines, drawerOpen, closeDrawer } = useStore();
  const { quote } = useCartQuote(drawerOpen ? lines : []);

  useEffect(() => {
    if (!drawerOpen) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;
  const hasProblem = quote?.lines.some((l) => l.problem);
  const subtotal = quote?.subtotal ?? lines.reduce((s, l) => s + l.price * l.quantity, 0);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t.cart.title}>
      <div className="backdrop absolute inset-0 bg-ink/50" onClick={closeDrawer} />
      <aside className="drawer absolute inset-y-0 end-0 w-full max-w-md bg-paper flex flex-col">
        <div className="flex h-16 items-center justify-between px-5 border-b border-line">
          <h2 className="display text-2xl">{t.cart.title}</h2>
          <button className="p-2 -me-2" onClick={closeDrawer} aria-label={t.nav.close}>
            <IconClose />
          </button>
        </div>
        {lines.length === 0 ? (
          <div className="flex-1 grid place-items-center px-8 text-center">
            <div>
              <IconBag className="size-10 mx-auto text-mute" />
              <p className="mt-4 text-mute">{t.cart.empty}</p>
              <Link href={`/${locale}/shop`} onClick={closeDrawer} className="btn btn-solid mt-6">
                {t.cart.continue}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5">
              <CartLines locale={locale} compact quote={quote} />
            </div>
            <div className="border-t border-line p-5 space-y-3">
              <div className="flex justify-between text-sm">
                <span>{t.cart.subtotal}</span>
                <span className="font-semibold num">{formatEGP(subtotal, locale)}</span>
              </div>
              <div className="flex justify-between text-sm text-mute">
                <span>{t.cart.shipping}</span>
                <span>{t.cart.shippingAtCheckout}</span>
              </div>
              {hasProblem ? <p className="text-sm text-danger">{t.cart.fixProblems}</p> : null}
              <Link
                href={`/${locale}/checkout`}
                onClick={(e) => (hasProblem ? e.preventDefault() : closeDrawer())}
                aria-disabled={hasProblem}
                className={`btn btn-solid w-full ${hasProblem ? "opacity-40 pointer-events-none" : ""}`}
              >
                {t.cart.checkout}
              </Link>
              <Link href={`/${locale}/cart`} onClick={closeDrawer} className="block text-center text-sm underline underline-offset-4">
                {t.cart.title}
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
