import { desc, eq, isNotNull, sql } from "drizzle-orm";
import { CreditAdjustForm, NewDiscountForm, ReferralSettingsForm } from "@/components/admin/DiscountForms";
import { db, schema } from "@/lib/db";
import { formatDate, formatEGP } from "@/lib/i18n";
import { toggleDiscountCode } from "@/server/actions/admin";
import { requireAdmin } from "@/server/auth";
import { getSettings } from "@/server/settings";

export const metadata = { title: "الخصومات والإحالات" };

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="border border-line p-5 sm:p-6">
      <h2 className="font-bold text-lg">{title}</h2>
      {note ? <p className="mt-1 text-sm text-mute">{note}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default async function DiscountsAdmin() {
  await requireAdmin("owner");
  const o = schema.orders;
  const [s, codes, refStats, topReferrers, creditOut] = await Promise.all([
    getSettings(),
    db.select().from(schema.discountCodes).orderBy(desc(schema.discountCodes.createdAt)),
    db
      .select({
        orders: sql<number>`count(*)::int`,
        delivered: sql<number>`count(*) filter (where ${o.referralRewardedAt} is not null and ${o.status} <> 'cancelled')::int`,
        discount: sql<number>`coalesce(sum(${o.discountAmount}) filter (where ${o.status} <> 'cancelled'), 0)::int`,
      })
      .from(o)
      .where(isNotNull(o.referrerId)),
    db
      .select({ name: schema.customers.name, phone: schema.customers.phone, code: schema.customers.referralCode, n: sql<number>`count(*)::int` })
      .from(o)
      .innerJoin(schema.customers, eq(schema.customers.id, o.referrerId))
      .where(sql`${o.status} <> 'cancelled'`)
      .groupBy(schema.customers.id)
      .orderBy(desc(sql`count(*)`))
      .limit(10),
    db.select({ total: sql<number>`coalesce(sum(${schema.customers.creditBalance}), 0)::int` }).from(schema.customers),
  ]);
  const now = new Date();
  const st = refStats[0];
  return (
    <div className="space-y-8 max-w-4xl">
      <h1 className="display text-4xl">الخصومات والإحالات</h1>

      <Card title="هات صاحبك" note="كل عميل عنده حساب بياخد كود خاص بيه في صفحة «حسابي». صاحبه ياخد خصم على أول أوردر، وصاحب الكود ياخد رصيد لما الأوردر يتسلم. لو الأوردر اتلغى بعد كده الرصيد بيتسحب.">
        <ReferralSettingsForm r={s.referral} />
        <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm border-t border-line pt-5">
          <div><dt className="text-mute">طلبات بكود صاحب</dt><dd className="text-2xl font-bold num">{st?.orders ?? 0}</dd></div>
          <div><dt className="text-mute">اتسلمت واتدفع رصيدها</dt><dd className="text-2xl font-bold num">{st?.delivered ?? 0}</dd></div>
          <div><dt className="text-mute">إجمالي خصم الأصحاب</dt><dd className="text-2xl font-bold num">{formatEGP(st?.discount ?? 0, "ar")}</dd></div>
          <div><dt className="text-mute">رصيد عند العملاء دلوقتي</dt><dd className="text-2xl font-bold num">{formatEGP(creditOut[0]?.total ?? 0, "ar")}</dd></div>
        </dl>
        {topReferrers.length ? (
          <div className="mt-6">
            <h3 className="eyebrow text-mute">أكتر ناس جابوا أصحابهم</h3>
            <ul className="mt-2 divide-y divide-line text-sm">
              {topReferrers.map((r) => (
                <li key={r.phone} className="flex justify-between py-2">
                  <span>{r.name} <span className="text-mute num" dir="ltr">{r.phone} · {r.code}</span></span>
                  <span className="num font-semibold">{r.n}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Card>

      <Card title="كود خصم جديد" note="للحملات والإنفلونسرز. العميل بيكتبه في صفحة الدفع. كود واحد بس في كل أوردر.">
        <NewDiscountForm />
      </Card>

      <Card title="أكواد الخصم">
        {codes.length === 0 ? (
          <p className="text-mute text-sm">لسه مفيش أكواد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm [&_td]:pe-4 [&_th]:pe-4">
              <thead className="text-mute text-start">
                <tr className="border-b border-line">
                  <th className="py-2 text-start font-normal">الكود</th>
                  <th className="py-2 text-start font-normal">الخصم</th>
                  <th className="py-2 text-start font-normal">الاستخدام</th>
                  <th className="py-2 text-start font-normal">المدة</th>
                  <th className="py-2 text-start font-normal">الحالة</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {codes.map((c) => {
                  const expired = (c.endsAt && c.endsAt < now) || (c.maxUses !== null && c.usedCount >= c.maxUses);
                  return (
                    <tr key={c.id} className={c.active && !expired ? "" : "text-mute"}>
                      <td className="py-3 font-semibold num" dir="ltr">{c.code}</td>
                      <td className="py-3 num">
                        {c.kind === "percent" ? `${c.value}٪` : formatEGP(c.value, "ar")}
                        {c.minSubtotal ? <span className="block text-xs text-mute">فوق {formatEGP(c.minSubtotal, "ar")}</span> : null}
                      </td>
                      <td className="py-3 num">
                        {c.usedCount}{c.maxUses !== null ? ` / ${c.maxUses}` : ""}
                        {c.oncePerCustomer ? <span className="block text-xs text-mute">مرة لكل رقم</span> : null}
                      </td>
                      <td className="py-3 text-xs num">
                        {c.startsAt ? `من ${formatDate(c.startsAt, "ar")}` : ""}
                        {c.endsAt ? <span className="block">لـ {formatDate(c.endsAt, "ar")}</span> : c.startsAt ? null : "مفتوح"}
                      </td>
                      <td className="py-3">{!c.active ? "موقوف" : expired ? "خلص" : "شغال"}</td>
                      <td className="py-3 text-end">
                        <form action={toggleDiscountCode}>
                          <input type="hidden" name="id" value={c.id} />
                          <button className="underline text-xs">{c.active ? "وقّفه" : "شغّله"}</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="تعديل رصيد عميل" note="لو عايز تدي عميل رصيد كتعويض أو هدية، أو تصحح رصيد. العميل لازم يكون عامل حساب.">
        <CreditAdjustForm />
      </Card>
    </div>
  );
}
