import { getDict } from "@/lib/dictionaries";
import { formatDate, formatEGP, type Locale } from "@/lib/i18n";
import { COURIER_TRACKING_URL } from "@/server/shipping";

type Order = {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  fullName: string;
  phone: string;
  governorate: string;
  area: string;
  address: string;
  subtotal: number;
  shippingFee: number;
  discountCode?: string | null;
  discountAmount?: number;
  creditUsed?: number;
  linkCreditUsed?: number;
  isGift?: boolean;
  referrerId?: number | null;
  total: number;
  courier: string | null;
  trackingNumber: string | null;
  createdAt: Date;
  items: { id: number; nameAr: string; nameEn: string; size: string; colorNameAr: string; colorNameEn: string; unitPrice: number; quantity: number; imageUrl: string | null }[];
  events: { id: number; status: string; createdAt: Date }[];
};

const FLOW = ["pending_review", "confirmed", "preparing", "shipped", "delivered"];

export function OrderSummary({ order: o, locale }: { order: Order; locale: Locale }) {
  const t = getDict(locale);
  const step = FLOW.indexOf(o.status);
  const payLabel =
    o.paymentMethod === "cod" ? t.order.unpaid : ({ paid: t.order.paid, pending: t.order.pending, failed: t.order.failed, refunded: t.order.refunded, unpaid: t.order.pending } as Record<string, string>)[o.paymentStatus];
  const trackUrl = o.courier && o.trackingNumber ? COURIER_TRACKING_URL[o.courier]?.(o.trackingNumber) : undefined;
  return (
    <div className="space-y-10">
      <div>
        <p className="eyebrow text-mute">{t.order.status}</p>
        {o.status === "cancelled" ? (
          <p className="mt-2 text-xl font-semibold text-danger">{t.statuses.cancelled}</p>
        ) : (
          <ol className="mt-4 grid grid-cols-5 gap-1.5" aria-label={t.order.status}>
            {FLOW.map((s, i) => (
              <li key={s} className="min-w-0">
                <div className={`h-1 ${i <= step ? "bg-ink" : "bg-line"}`} />
                <p className={`mt-2 text-[11px] sm:text-xs leading-tight ${i === step ? "font-bold" : i < step ? "" : "text-mute"}`} aria-current={i === step ? "step" : undefined}>
                  {t.statuses[s]}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="grid sm:grid-cols-2 gap-6 text-sm">
        <div>
          <p className="eyebrow text-mute">{t.order.deliverTo}</p>
          <p className="mt-2 font-semibold">{o.fullName}</p>
          <p className="num" dir="ltr">{o.phone}</p>
          <p>{o.governorate} · {o.area}</p>
          <p className="text-mute">{o.address}</p>
        </div>
        <div>
          <p className="eyebrow text-mute">{t.order.payment}</p>
          <p className="mt-2 font-semibold">{payLabel}</p>
          {o.trackingNumber ? (
            <>
              <p className="eyebrow text-mute mt-4">{t.order.tracking}</p>
              {trackUrl ? (
                <a href={trackUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-semibold underline num">{o.trackingNumber}</a>
              ) : (
                <p className="mt-2 font-semibold num">{o.trackingNumber}</p>
              )}
            </>
          ) : null}
        </div>
      </div>
      <div>
        <p className="eyebrow text-mute">{t.order.items}</p>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {o.items.map((it) => (
            <li key={it.id} className="py-3 flex gap-3 items-center">
              <div className="w-14 aspect-[3/4] bg-bone overflow-hidden shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {it.imageUrl ? <img src={it.imageUrl} alt="" className="size-full object-cover" /> : null}
              </div>
              <div className="flex-1 text-sm">
                <p className="font-semibold">{locale === "ar" ? it.nameAr : it.nameEn}</p>
                <p className="text-mute">{locale === "ar" ? it.colorNameAr : it.colorNameEn} · <span className="num">{it.size}</span> · <span className="num">×{it.quantity}</span></p>
              </div>
              <p className="text-sm font-semibold num">{formatEGP(it.unitPrice * it.quantity, locale)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 text-sm max-w-xs ms-auto">
          <div className="flex justify-between"><dt>{t.cart.subtotal}</dt><dd className="num">{formatEGP(o.subtotal, locale)}</dd></div>
          <div className="flex justify-between"><dt>{t.cart.shipping}</dt><dd className="num">{o.shippingFee === 0 ? t.cart.free : formatEGP(o.shippingFee, locale)}</dd></div>
          {o.discountAmount ? (
            <div className="flex justify-between"><dt>{o.referrerId ? t.checkout.referralDiscount : t.checkout.discount} <span className="text-mute num" dir="ltr">{o.discountCode}</span></dt><dd className="num">−<bdi>{formatEGP(o.discountAmount, locale)}</bdi></dd></div>
          ) : null}
          {o.linkCreditUsed ? (
            <div className="flex justify-between"><dt>{o.isGift ? t.checkout.giftLine : t.checkout.linkCreditShort}</dt><dd className="num">−<bdi>{formatEGP(o.linkCreditUsed, locale)}</bdi></dd></div>
          ) : null}
          {o.creditUsed ? (
            <div className="flex justify-between"><dt>{t.checkout.credit}</dt><dd className="num">−<bdi>{formatEGP(o.creditUsed, locale)}</bdi></dd></div>
          ) : null}
          <div className="flex justify-between font-bold text-base pt-1"><dt>{t.cart.total}</dt><dd className="num">{formatEGP(o.total, locale)}</dd></div>
        </dl>
      </div>
      {o.events.length ? (
        <div>
          <p className="eyebrow text-mute">{t.order.timeline}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[...o.events].reverse().map((e) => (
              <li key={e.id} className="flex justify-between gap-4">
                <span className="font-semibold">{t.statuses[e.status]}</span>
                <span className="text-mute num">{formatDate(e.createdAt, locale)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
