import type { Metadata } from "next";
import Link from "next/link";
import { AuthForms } from "@/components/store/AuthForms";
import { CashOutForm } from "@/components/store/CashOutForm";
import { LinkShare } from "@/components/store/LinkShare";
import { getDict } from "@/lib/dictionaries";
import { formatDate, formatEGP, type Locale } from "@/lib/i18n";
import { logoutCustomer } from "@/server/actions/customer";
import { getCustomer } from "@/server/auth";
import { getCustomerOrders } from "@/server/orders";
import { ensureLink, getMyLinks, getProgram } from "@/server/product-referrals";
import { getRewardsSummary } from "@/server/rewards";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<{ take?: string }> }) {
  const { locale } = await params;
  const { take } = await searchParams;
  const t = getDict(locale);
  const me = await getCustomer();
  const takeId = take && /^\d{1,9}$/.test(take) ? Number(take) : null;
  if (!me) {
    return (
      <div className="container-x pt-12">
        <h1 className="display text-5xl sm:text-6xl mb-10">{t.account.title}</h1>
        {takeId ? <p className="mb-8 max-w-md font-semibold">{t.account.links.takeIntro}</p> : null}
        <AuthForms locale={locale} next={takeId ? `/${locale}/account?take=${takeId}` : undefined} />
      </div>
    );
  }
  // "Get your link" from a product page lands here: make the link if that product's program is live.
  if (takeId && (await getProgram(takeId))?.live) await ensureLink(me.id, takeId);
  const [orders, rewards, links, settings] = await Promise.all([getCustomerOrders(me.id), getRewardsSummary(me.id), getMyLinks(me.id), getSettings()]);
  const cash = settings.productReferral;
  const C = t.account.cashOut;
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const L = t.account.links;
  return (
    <div className="container-x pt-12 max-w-3xl">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <h1 className="display text-4xl sm:text-6xl">{t.account.hello(me.name.split(" ")[0])}</h1>
        <form action={logoutCustomer}>
          <input type="hidden" name="locale" value={locale} />
          <button className="link-draw text-sm">{t.account.logout}</button>
        </form>
      </div>
      {links.length ? (
        <section id="links" className="mt-12 scroll-mt-24">
          <h2 className="display text-3xl sm:text-4xl">{L.title}</h2>
          <div className="mt-6 space-y-6">
            {links.map((x) => {
              const name = locale === "ar" ? x.product.nameAr : x.product.nameEn;
              const href = `${site}/${locale}/product/${x.product.slug}?r=${x.link.code}`;
              const need = x.ordersForGift ?? 0;
              const done = Math.min(x.link.progress, need || x.link.progress);
              const giftReady = x.live && need > 0 && x.link.progress >= need && (x.giftsLeft === null || x.giftsLeft > 0);
              return (
                <article key={x.link.id} className="border border-line p-5 sm:p-6" data-link-card={x.link.code}>
                  <div className="flex items-baseline justify-between gap-4 flex-wrap">
                    <h3 className="font-bold text-lg">{name}</h3>
                    {need ? <p className="display text-4xl num" data-progress>{L.progress(done, need)}</p> : null}
                  </div>
                  {need ? (
                    <div className="mt-3 h-2 bg-bone" role="progressbar" aria-valuemin={0} aria-valuemax={need} aria-valuenow={done}>
                      <div className="h-full bg-ink" style={{ width: `${Math.min(100, (done / need) * 100)}%` }} />
                    </div>
                  ) : null}
                  <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-mute">{L.available}</dt>
                      <dd className="text-2xl font-bold num" data-balance>{formatEGP(x.balance, locale)}</dd>
                    </div>
                    <div>
                      <dt className="text-mute">{L.onTheWay(x.onTheWay)}</dt>
                      {x.returnWindowDays !== null ? <dd className="text-xs text-mute mt-1">{L.onTheWayHint(x.returnWindowDays)}</dd> : null}
                    </div>
                  </dl>
                  {x.giftsLeft !== null ? <p className="mt-2 text-xs text-mute">{L.giftsLeft(x.giftsLeft)}</p> : null}
                  {x.link.status === "paused" ? (
                    <p className="mt-4 text-sm bg-bone p-3">{L.paused}</p>
                  ) : !x.live ? (
                    <p className="mt-4 text-sm bg-bone p-3">{L.off}</p>
                  ) : (
                    <>
                      {giftReady ? <p className="mt-4 font-semibold">{x.giftShippingByBrand ? L.giftReadyBrand : L.giftReady}</p> : null}
                      <p className="mt-4 text-xs text-mute break-all num" dir="ltr">{href}</p>
                      <LinkShare link={href} text={L.shareText(name, href)} shareLabel={L.share} copyLabel={t.account.copyLink} copiedLabel={t.account.copied} />
                      {giftReady || x.balance > 0 ? (
                        <Link href={`/${locale}/product/${x.product.slug}`} className="btn btn-ghost mt-3">
                          {giftReady ? L.orderGift : L.buyWithCredit(formatEGP(Math.min(x.balance, x.product.price), locale))}
                        </Link>
                      ) : null}
                    </>
                  )}
                  {x.withdrawals[0] ? (
                    <p className="mt-3 text-sm" data-withdrawal={x.withdrawals[0].status}>
                      {C[x.withdrawals[0].status](formatEGP(x.withdrawals[0].amount, locale))}
                    </p>
                  ) : null}
                  {cash.creditCashable && x.balance > 0 && x.withdrawals[0]?.status !== "pending" ? (
                    cash.minWithdrawal !== null && x.balance < cash.minWithdrawal ? (
                      <p className="mt-3 text-xs text-mute">{C.min(formatEGP(cash.minWithdrawal, locale))}</p>
                    ) : (
                      <CashOutForm locale={locale} linkId={x.link.id} balance={x.balance} />
                    )
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
      {rewards.balance > 0 || rewards.ledger.length > 0 ? (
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
