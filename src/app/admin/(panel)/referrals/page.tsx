import { asc, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { ReferralGlobalsForm, ReferralProgramForm } from "@/components/admin/ReferralForms";
import { db, schema } from "@/lib/db";
import { formatDate, formatEGP } from "@/lib/i18n";
import { decideWithdrawal, reviewReferral, toggleReferralLink } from "@/server/actions/admin";
import { requireAdmin } from "@/server/auth";
import { getPendingAttributions, getProgram, getReviewQueue, getWithdrawals } from "@/server/product-referrals";
import { getSettings } from "@/server/settings";

export const metadata = { title: "شارك واكسب" };

const FLAG: Record<string, string> = { same_address: "نفس عنوان طلب تاني على اللينك أو عنوان صاحب اللينك" };
const PAY: Record<string, string> = { unpaid: "لسه ما اتحصلتش", pending: "مستني الدفع", paid: "اتحصلت", failed: "فشل", refunded: "اترد" };

function Card({ title, note, children, id }: { title: string; note?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="border border-line p-5 sm:p-6">
      <h2 className="font-bold text-lg">{title}</h2>
      {note ? <p className="mt-1 text-sm text-mute">{note}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default async function ReferralsAdmin({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  await requireAdmin("owner");
  const sp = await searchParams;
  const [s, products, queue, pending, links, cashOuts] = await Promise.all([
    getSettings(),
    db.select().from(schema.products).where(sql`${schema.products.status} <> 'archived'`).orderBy(asc(schema.products.createdAt)),
    getReviewQueue(),
    getPendingAttributions(),
    db
      .select({
        id: schema.referralLinks.id,
        code: schema.referralLinks.code,
        status: schema.referralLinks.status,
        clicks: schema.referralLinks.clicks,
        progress: schema.referralLinks.progress,
        giftsTaken: schema.referralLinks.giftsTaken,
        owner: schema.customers.name,
        phone: schema.customers.phone,
        product: schema.products.nameAr,
        orders: sql<number>`(select count(*)::int from ${schema.orders} o where o.referral_link_id = ${schema.referralLinks.id} and o.referral_state in ('pending','credited'))`,
        balance: sql<number>`(select coalesce(sum(amount),0)::int from ${schema.creditLedger} c where c.referral_link_id = ${schema.referralLinks.id})`,
      })
      .from(schema.referralLinks)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.referralLinks.customerId))
      .innerJoin(schema.products, eq(schema.products.id, schema.referralLinks.productId))
      .orderBy(desc(schema.referralLinks.createdAt))
      .limit(100),
    getWithdrawals("pending"),
  ]);
  const g = s.productReferral;
  const withProgram = await db.select({ id: schema.referralPrograms.productId }).from(schema.referralPrograms);
  const selected = products.find((p) => String(p.id) === sp.product) ?? products.find((p) => withProgram.some((w) => w.id === p.id)) ?? products[0];
  const prog = selected ? await getProgram(selected.id) : null;
  const pr = prog?.program;
  const outstanding = await db.select({ t: sql<number>`coalesce(sum(${schema.creditLedger.amount}), 0)::int` }).from(schema.creditLedger).where(sql`${schema.creditLedger.referralLinkId} is not null`);

  return (
    <div className="space-y-8 max-w-4xl">
      <h1 className="display text-4xl">شارك واكسب</h1>
      <p className="text-sm text-mute max-w-2xl">
        العميل بياخد لينك لمنتج واحد. كل طلب من لينكه يتسلم ويتحصّل ويعدّي مدة الاسترجاع، يدخل قايمة المراجعة. لما توافق، صاحب اللينك ياخد رصيد على نفس المنتج.
        كل الأرقام هنا انت اللي بتملاها، والبرنامج بيفضل مقفول لحد ما تتملا والحاسبة توافق.
      </p>

      <Card id="review" title={`مستني موافقتك (${queue.length})`} note="طلبات اتسلمت واتحصّلت وعدّت مدة الاسترجاع. وافق عشان الرصيد ينزل لصاحب اللينك.">
        {queue.length === 0 ? (
          <p className="text-sm text-mute">مفيش طلبات مستنية دلوقتي.</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line text-sm">
            {queue.map((q) => {
              const msg = `أهلاً ${q.ownerName.split(" ")[0]}، طلب جديد من لينكك على ${q.productName} اتحسب. بقيت ${q.progress + 1}. شوف رصيدك في «لينكاتي».`;
              return (
                <li key={q.id} className="py-4 space-y-2" data-review={q.orderNumber}>
                  <p>
                    <Link href={`/admin/orders/${q.id}`} className="font-semibold num underline" dir="ltr">{q.orderNumber}</Link> · {q.productName} · المشتري {q.buyer} <span className="num" dir="ltr">{q.buyerPhone}</span>
                  </p>
                  <p className="text-mute">
                    صاحب اللينك: {q.ownerName} <span className="num" dir="ltr">{q.ownerPhone}</span> · اتسلم {q.deliveredAt ? formatDate(q.deliveredAt, "ar") : "—"} · الرصيد <span className="num">{formatEGP(q.credit, "ar")}</span>
                  </p>
                  {q.flags.length ? <p className="text-danger font-semibold">⚠ {q.flags.map((f) => FLAG[f] ?? f).join("، ")}</p> : null}
                  <div className="flex flex-wrap gap-2">
                    <form action={reviewReferral}>
                      <input type="hidden" name="orderId" value={q.id} />
                      <input type="hidden" name="decision" value="approve" />
                      <button className="btn btn-solid">وافق</button>
                    </form>
                    <form action={reviewReferral}>
                      <input type="hidden" name="orderId" value={q.id} />
                      <input type="hidden" name="decision" value="reject" />
                      <button className="btn btn-ghost">ارفض</button>
                    </form>
                    <a className="btn border-line hover:border-ink" target="_blank" rel="noopener noreferrer" href={`https://wa.me/2${q.ownerPhone}?text=${encodeURIComponent(msg)}`}>
                      رسالة واتساب جاهزة
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {g.creditCashable || cashOuts.length ? (
        <Card id="cash-outs" title={`طلبات سحب الرصيد (${cashOuts.length})`} note="حوّل المبلغ من محفظتك أو إنستاباي، وبعدين دوس «اتحوّل». لو رفضت، الرصيد والعداد بيرجعوا للعميل.">
          {cashOuts.length === 0 ? (
            <p className="text-sm text-mute">مفيش طلبات.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line text-sm">
              {cashOuts.map(({ w, name, phone, product }) => (
                <li key={w.id} className="py-4 space-y-2" data-cash-out-row={w.id}>
                  <p>
                    <span className="font-semibold">{name}</span> <span className="num" dir="ltr">{phone}</span> · {product ?? "—"} · <span className="font-bold num">{formatEGP(w.amount, "ar")}</span>
                  </p>
                  <p>
                    {w.method === "wallet" ? "محفظة" : "إنستاباي"}: <span className="num font-semibold" dir="ltr">{w.account}</span> · <span className="text-mute">{formatDate(w.createdAt, "ar")}</span>
                  </p>
                  <div className="flex flex-wrap gap-2 items-end">
                    <form action={decideWithdrawal} className="flex gap-2 items-end">
                      <input type="hidden" name="withdrawalId" value={w.id} />
                      <input type="hidden" name="decision" value="paid" />
                      <input name="reference" placeholder="رقم العملية (اختياري)" className="field w-48" dir="ltr" />
                      <button className="btn btn-solid">اتحوّل</button>
                    </form>
                    <form action={decideWithdrawal}>
                      <input type="hidden" name="withdrawalId" value={w.id} />
                      <input type="hidden" name="decision" value="reject" />
                      <button className="btn btn-ghost">ارفض</button>
                    </form>
                    <a className="btn border-line hover:border-ink" target="_blank" rel="noopener noreferrer" href={`https://wa.me/2${phone}?text=${encodeURIComponent(`أهلاً ${name.split(" ")[0]}، حوّلنالك ${w.amount} جنيه على ${w.method === "wallet" ? "المحفظة" : "إنستاباي"} ${w.account}. شكرًا إنك بتشارك VOLK.`)}`}>
                      رسالة واتساب جاهزة
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      <Card title="الإعدادات العامة" note="لكل المنتجات.">
        <ReferralGlobalsForm g={g} />
      </Card>

      <Card title="إعدادات المنتج والحاسبة">
        {products.length === 0 ? (
          <p className="text-sm text-mute">ضيف منتج الأول.</p>
        ) : (
          <>
            {products.length > 1 ? (
              <nav className="flex flex-wrap gap-2 mb-5">
                {products.map((p) => (
                  <Link key={p.id} href={`/admin/referrals?product=${p.id}`} className={`px-3 py-1 text-sm border ${p.id === selected!.id ? "border-ink font-semibold" : "border-line"}`}>
                    {p.nameAr}
                  </Link>
                ))}
              </nav>
            ) : null}
            <p className="mb-4 text-sm">
              {selected!.nameAr}:{" "}
              <span className={`font-semibold ${prog?.live ? "" : "text-danger"}`} data-live={prog?.live ? "1" : "0"}>
                {prog?.live ? "شغال" : "مقفول"}
              </span>
            </p>
            <ReferralProgramForm
              key={selected!.id}
              productId={selected!.id}
              price={selected!.price}
              creditCap={g.creditCap}
              init={{
                enabled: pr?.enabled ?? false,
                unitCost: pr?.unitCost ?? null,
                packaging: pr?.packaging ?? null,
                shippingCost: pr?.shippingCost ?? null,
                returnRatePct: pr?.returnRatePct ?? null,
                returnCost: pr?.returnCost ?? null,
                paymentFee: pr?.paymentFee ?? null,
                creditPerOrder: pr?.creditPerOrder ?? null,
                ordersForGift: pr?.ordersForGift ?? null,
                maxGifts: pr?.maxGifts ?? null,
                giftShippingPayer: pr?.giftShippingPayer === "brand" ? "brand" : "customer",
                giftShippingCost: pr?.giftShippingCost ?? null,
              }}
            />
          </>
        )}
      </Card>

      <Card title="طلبات في الطريق" note="جت من لينكات ولسه ما اتحسبتش.">
        {pending.length === 0 ? (
          <p className="text-sm text-mute">مفيش.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {pending.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                <Link href={`/admin/orders/${p.id}`} className="num underline" dir="ltr">{p.orderNumber}</Link>
                <span>{p.ownerName}</span>
                <span className="text-mute">{PAY[p.paymentStatus]}{p.deliveredAt ? ` · اتسلم ${formatDate(p.deliveredAt, "ar")}` : ""}</span>
                {p.flags.length ? <span className="text-danger">⚠</span> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="اللينكات" note={`رصيد مفتوح عند العملاء على المنتجات: ${formatEGP(outstanding[0]?.t ?? 0, "ar")}`}>
        {links.length === 0 ? (
          <p className="text-sm text-mute">لسه محدش خد لينك.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-mute text-start">
                <tr><th className="text-start py-2">صاحبه</th><th className="text-start">المنتج</th><th>ضغطات</th><th>طلبات</th><th>التقدم</th><th>الرصيد</th><th></th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {links.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2">{l.owner} <span className="text-mute num block" dir="ltr">{l.phone} · {l.code}</span></td>
                    <td>{l.product}</td>
                    <td className="num text-center">{l.clicks}</td>
                    <td className="num text-center">{l.orders}</td>
                    <td className="num text-center">{l.progress}{l.giftsTaken ? ` (+${l.giftsTaken} هدية)` : ""}</td>
                    <td className="num text-center">{formatEGP(l.balance, "ar")}</td>
                    <td>
                      <form action={toggleReferralLink}>
                        <input type="hidden" name="linkId" value={l.id} />
                        <input type="hidden" name="status" value={l.status === "active" ? "paused" : "active"} />
                        <button className="underline text-xs">{l.status === "active" ? "وقّف" : "شغّل"}</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
