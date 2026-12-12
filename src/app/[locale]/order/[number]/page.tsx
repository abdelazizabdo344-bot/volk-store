import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderSummary } from "@/components/store/OrderSummary";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { getOrderForCustomerView } from "@/server/orders";

export const metadata: Metadata = { robots: { index: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ locale: Locale; number: string }>; searchParams: Promise<{ t?: string; pay?: string }> }) {
  const { locale, number } = await params;
  const { t: token, pay } = await searchParams;
  const t = getDict(locale);
  if (!token) notFound();
  const order = await getOrderForCustomerView(decodeURIComponent(number), token);
  if (!order) notFound();
  return (
    <div className="container-x max-w-3xl pt-12">
      <p className="eyebrow text-mute">{t.order.number}</p>
      <p className="latin-display text-4xl sm:text-5xl mt-2 select-all" dir="ltr">{order.orderNumber}</p>
      <h1 className="display text-3xl sm:text-5xl mt-8">{t.order.thanks}</h1>
      <p className="mt-3 text-mute">{t.order.whatsNext} {t.order.keep}</p>
      {pay === "failed" ? <p className="mt-4 text-danger" role="alert">{t.checkout.errors.payment_start}</p> : null}
      <div className="mt-10">
        <OrderSummary order={order} locale={locale} />
      </div>
      <div className="mt-12 flex flex-wrap gap-3">
        <Link href={`/${locale}/shop`} className="btn btn-solid">{t.cart.continue}</Link>
        <Link href={`/${locale}/track`} className="btn btn-ghost">{t.nav.track}</Link>
      </div>
    </div>
  );
}
