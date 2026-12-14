import Link from "next/link";
import { getDict } from "@/lib/dictionaries";
import { formatEGP, type Locale } from "@/lib/i18n";

/** Under the buy buttons: what the product link earns, and the gift's shipping, before anyone shares. */
export function ShareEarnBox({
  locale,
  productId,
  name,
  credit,
  ordersForGift,
  shipping,
  hasLink,
  cashOut,
}: {
  locale: Locale;
  productId: number;
  name: string;
  credit: number;
  ordersForGift: number;
  /** null = the brand pays; otherwise the cheapest and dearest governorate fee */
  shipping: { min: number; max: number } | null;
  hasLink: boolean;
  /** null = cash-out is off; otherwise the minimum to withdraw (null = none) */
  cashOut: { min: number | null } | null;
}) {
  const t = getDict(locale).product.shareEarn;
  const range = shipping ? (shipping.min === shipping.max ? formatEGP(shipping.min, locale) : `${formatEGP(shipping.min, locale)} – ${formatEGP(shipping.max, locale)}`) : "";
  return (
    <section className="mt-8 border border-ink p-5" data-share-earn>
      <h2 className="font-bold text-lg">{t.title(name)}</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink/80">{t.body(formatEGP(credit, locale), ordersForGift, name)}</p>
      <p className="mt-2 text-sm font-semibold">{shipping ? t.shipCustomer(range) : t.shipBrand}</p>
      {cashOut ? <p className="mt-2 text-sm">{t.cashOut(cashOut.min !== null ? formatEGP(cashOut.min, locale) : null)}</p> : null}
      <p className="mt-1 text-xs text-mute">{t.noPurchase}</p>
      <Link href={`/${locale}/account?take=${productId}#links`} className="btn btn-solid w-full mt-4">
        {t.cta}
      </Link>
      {hasLink ? <p className="mt-2 text-xs text-mute text-center">{t.mine}</p> : null}
    </section>
  );
}
