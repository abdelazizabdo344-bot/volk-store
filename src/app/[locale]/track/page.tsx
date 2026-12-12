import type { Metadata } from "next";
import { OrderSummary } from "@/components/store/OrderSummary";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { rateLimit } from "@/lib/rate-limit";
import { trackOrder } from "@/server/orders";

export const metadata: Metadata = { title: "Track order", robots: { index: false } };

export default async function TrackPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<{ n?: string; p?: string }> }) {
  const { locale } = await params;
  const { n, p } = await searchParams;
  const t = getDict(locale);
  let order = null;
  let limited = false;
  if (n && p) {
    limited = !(await rateLimit("track", 20, 60_000));
    if (!limited) order = await trackOrder(n.slice(0, 40), p.slice(0, 20));
  }
  return (
    <div className="container-x max-w-3xl pt-12">
      <h1 className="display text-5xl sm:text-6xl">{t.track.title}</h1>
      <p className="mt-3 text-mute">{t.track.body}</p>
      <form className="mt-8 grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end" method="get">
        <div>
          <label className="label" htmlFor="n">{t.track.orderNumber}</label>
          <input id="n" name="n" defaultValue={n} required className="field uppercase num" dir="ltr" placeholder="VLK-XXXXXX-XXXXX" />
        </div>
        <div>
          <label className="label" htmlFor="p">{t.track.phone}</label>
          <input id="p" name="p" defaultValue={p} required className="field num" dir="ltr" inputMode="tel" placeholder="01xxxxxxxxx" />
        </div>
        <button className="btn btn-solid">{t.track.submit}</button>
      </form>
      {limited ? <p className="mt-8 text-danger" role="alert">{t.checkout.errors.rate}</p> : null}
      {n && p && !order && !limited ? <p className="mt-8 text-danger" role="alert">{t.track.notFound}</p> : null}
      {order ? (
        <div className="mt-12 border-t border-line pt-10">
          <p className="latin-display text-3xl" dir="ltr">{order.orderNumber}</p>
          <div className="mt-8"><OrderSummary order={order} locale={locale} /></div>
        </div>
      ) : null}
    </div>
  );
}
