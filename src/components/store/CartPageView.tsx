"use client";

import Link from "next/link";
import { getDict } from "@/lib/dictionaries";
import { formatEGP, type Locale } from "@/lib/i18n";
import { CartLines, useCartQuote } from "./Cart";
import { useStore } from "./StoreProvider";

export function CartPageView({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { lines, ready } = useStore();
  const { quote } = useCartQuote(lines);
  const hasProblem = quote?.lines.some((l) => l.problem);
  const subtotal = quote?.subtotal ?? lines.reduce((s, l) => s + l.price * l.quantity, 0);
  return (
    <div className="container-x pt-10 pb-10">
      <h1 className="display text-5xl sm:text-7xl">{t.cart.title}</h1>
      {!ready ? null : lines.length === 0 ? (
        <div className="py-20">
          <p className="text-mute text-lg">{t.cart.empty}</p>
          <Link href={`/${locale}/shop`} className="btn btn-solid mt-6">{t.cart.continue}</Link>
        </div>
      ) : (
        <div className="mt-10 grid lg:grid-cols-[1fr_380px] gap-10 items-start">
          <div className="border-t border-line">
            <CartLines locale={locale} quote={quote} />
          </div>
          <aside className="bg-bone p-6 space-y-3 lg:sticky lg:top-24">
            <div className="flex justify-between"><span>{t.cart.subtotal}</span><span className="font-semibold num">{formatEGP(subtotal, locale)}</span></div>
            <div className="flex justify-between text-mute text-sm"><span>{t.cart.shipping}</span><span>{t.cart.shippingAtCheckout}</span></div>
            {hasProblem ? <p className="text-sm text-danger" role="alert">{t.cart.fixProblems}</p> : null}
            <Link href={`/${locale}/checkout`} aria-disabled={hasProblem} className={`btn btn-solid w-full ${hasProblem ? "opacity-40 pointer-events-none" : ""}`}>
              {t.cart.checkout}
            </Link>
            <Link href={`/${locale}/shop`} className="block text-center text-sm underline underline-offset-4">{t.cart.continue}</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
