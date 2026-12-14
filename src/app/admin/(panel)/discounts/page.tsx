import { desc } from "drizzle-orm";
import { CreditAdjustForm, NewDiscountForm } from "@/components/admin/DiscountForms";
import { db, schema } from "@/lib/db";
import { formatDate, formatEGP } from "@/lib/i18n";
import { toggleDiscountCode } from "@/server/actions/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = { title: "الخصومات" };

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
  const codes = await db.select().from(schema.discountCodes).orderBy(desc(schema.discountCodes.createdAt));
  const now = new Date();
  return (
    <div className="space-y-8 max-w-4xl">
      <h1 className="display text-4xl">الخصومات</h1>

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
