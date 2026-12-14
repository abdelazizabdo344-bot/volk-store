import type { Metadata } from "next";
import Link from "next/link";
import { AuthForms } from "@/components/store/AuthForms";
import { ReferralCard } from "@/components/store/ReferralCard";
import { getDict } from "@/lib/dictionaries";
import { formatDate, formatEGP, type Locale } from "@/lib/i18n";
import { logoutCustomer } from "@/server/actions/customer";
import { getCustomer } from "@/server/auth";
import { getCustomerOrders } from "@/server/orders";
import { ensureReferralCode, getRewardsSummary } from "@/server/rewards";
import { getSettings } from "@/server/settings";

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
  const [orders, rewards, settings] = await Promise.all([getCustomerOrders(me.id), getRewardsSummary(me.id), getSettings()]);
  const ref = settings.referral;
  const referralOn = ref.enabled && ref.friendDiscount > 0;
  const code = referralOn ? await ensureReferralCode(me.id) : null;
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  return (
    <div className="container-x pt-12 max-w-3xl">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <h1 className="display text-4xl sm:text-6xl">{t.account.hello(me.name.split(" ")[0])}</h1>
        <form action={logoutCustomer}>
          <input type="hidden" name="locale" value={locale} />
          <button className="link-draw text-sm">{t.account.logout}</button>
        </form>
      </div>
      {code ? (
        <ReferralCard
          locale={locale}
          code={code}
          link={`${site}/${locale}?ref=${code}`}
          body={t.account.referBody(formatEGP(ref.friendDiscount, locale), formatEGP(ref.referrerReward, locale))}
          minNote={ref.minSubtotal ? t.account.referMin(formatEGP(ref.minSubtotal, locale)) : undefined}
        />
      ) : null}
      {referralOn || rewards.balance > 0 || rewards.ledger.length > 0 ? (
        <section className="mt-10">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <h2 className="eyebrow text-mute">{t.account.creditTitle}</h2>
              <p className="display text-5xl mt-2 num">{formatEGP(rewards.balance, locale)}</p>
              <p className="text-sm text-mute mt-1">{t.account.creditHint}</p>
            </div>
            {rewards.earned || rewards.pending ? (
              <div className="text-sm text-end">
                {rewards.earned ? <p>{t.account.earned(rewards.earned)}</p> : null}
                {rewards.pending ? <p className="text-mute">{t.account.pending(rewards.pending)}</p> : null}
              </div>
            ) : null}
          </div>
          {rewards.ledger.length ? (
            <>
              <h3 className="eyebrow text-mute mt-8">{t.account.history}</h3>
              <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
                {rewards.ledger.map((l) => (
                  <li key={l.id} className="flex justify-between gap-4 py-3">
                    <span>
                      {t.account.reasons[l.reason]}
                      {l.note ? <span className="text-mute"> · {l.note}</span> : null}
                      <span className="block text-xs text-mute num">{formatDate(l.createdAt, locale)}</span>
                    </span>
                    <span className={`num font-semibold whitespace-nowrap ${l.amount < 0 ? "text-mute" : ""}`} dir="ltr">
                      {l.amount > 0 ? "+" : "−"}{formatEGP(Math.abs(l.amount), locale)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}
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
