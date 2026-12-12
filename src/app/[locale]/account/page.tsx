import type { Metadata } from "next";
import Link from "next/link";
import { AuthForms } from "@/components/store/AuthForms";
import { getDict } from "@/lib/dictionaries";
import { formatDate, formatEGP, type Locale } from "@/lib/i18n";
import { logoutCustomer } from "@/server/actions/customer";
import { getCustomer } from "@/server/auth";
import { getCustomerOrders } from "@/server/orders";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getDict(locale);
  const me = await getCustomer();
  if (!me) {
    return (
      <div className="container-x pt-12">
        <h1 className="display text-5xl sm:text-6xl mb-10">{t.account.title}</h1>
        <AuthForms locale={locale} />
      </div>
    );
  }
  const orders = await getCustomerOrders(me.id);
  return (
    <div className="container-x pt-12 max-w-3xl">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <h1 className="display text-4xl sm:text-6xl">{t.account.hello(me.name.split(" ")[0])}</h1>
        <form action={logoutCustomer}>
          <input type="hidden" name="locale" value={locale} />
          <button className="link-draw text-sm">{t.account.logout}</button>
        </form>
      </div>
      <h2 className="eyebrow text-mute mt-12">{t.account.orders}</h2>
      {orders.length === 0 ? (
        <p className="mt-4">{t.account.noOrders} <Link href={`/${locale}/shop`} className="underline">{t.nav.shop}</Link></p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/${locale}/order/${o.orderNumber}?t=${o.accessToken}`} className="flex items-center justify-between gap-4 py-4 hover:bg-bone/60 px-2 -mx-2">
                <div>
                  <p className="font-semibold num" dir="ltr">{o.orderNumber}</p>
                  <p className="text-sm text-mute">{formatDate(o.createdAt, locale)} · {o.items.reduce((n, i) => n + i.quantity, 0)} {t.home.items}</p>
                </div>
                <div className="text-end">
                  <p className="text-sm font-semibold">{t.statuses[o.status]}</p>
                  <p className="text-sm num">{formatEGP(o.total, locale)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
