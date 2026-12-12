import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import Link from "next/link";
import { db, schema } from "@/lib/db";
import { getDict } from "@/lib/dictionaries";
import { formatDate, formatEGP } from "@/lib/i18n";
import { requireAdmin } from "@/server/auth";
import { ORDER_STATUSES } from "@/server/orders";

export const metadata = { title: "الطلبات" };
const t = getDict("ar");

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as (typeof ORDER_STATUSES)[number]) : null;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: SQL[] = [];
  if (status) where.push(eq(schema.orders.status, status));
  const q = sp.q?.trim().slice(0, 40);
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    where.push(or(ilike(schema.orders.orderNumber, like), ilike(schema.orders.phone, like), ilike(schema.orders.fullName, like))!);
  }
  const cond = where.length ? and(...where) : undefined;
  const [rows, counts] = await Promise.all([
    db.select().from(schema.orders).where(cond).orderBy(desc(schema.orders.createdAt)).limit(50).offset((page - 1) * 50),
    db.select({ status: schema.orders.status, n: sql<number>`count(*)::int` }).from(schema.orders).groupBy(schema.orders.status),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const link = (s: string | null) => `/admin/orders${s ? `?status=${s}` : ""}`;
  return (
    <div>
      <h1 className="display text-4xl">الطلبات</h1>
      <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar">
        <Link href={link(null)} aria-pressed={!status} className="chip whitespace-nowrap">الكل</Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={link(s)} aria-pressed={status === s} className="chip whitespace-nowrap">{t.statuses[s]} <span className="num ms-1 opacity-60">{count(s)}</span></Link>
        ))}
      </div>
      <form className="mt-4 max-w-sm">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <input name="q" defaultValue={q} placeholder="رقم الطلب أو الموبايل أو الاسم" className="field" aria-label="بحث في الطلبات" />
      </form>
      {rows.length === 0 ? (
        <p className="mt-10 text-mute">مفيش طلبات هنا.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-mute text-xs">
              <tr className="border-b border-line">
                <th className="py-2 text-start font-normal">الطلب</th>
                <th className="py-2 text-start font-normal">العميل</th>
                <th className="py-2 text-start font-normal">الحالة</th>
                <th className="py-2 text-start font-normal">الدفع</th>
                <th className="py-2 text-end font-normal">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-b border-line hover:bg-bone/60">
                  <td className="py-3">
                    <Link href={`/admin/orders/${o.id}`} className="font-semibold num underline-offset-4 hover:underline" dir="ltr">{o.orderNumber}</Link>
                    {o.isTest ? <span className="text-[10px] bg-danger text-paper px-1 ms-1">تجربة</span> : null}
                    <p className="text-xs text-mute">{formatDate(o.createdAt, "ar")}</p>
                  </td>
                  <td className="py-3">{o.fullName}<p className="text-xs text-mute num" dir="ltr">{o.phone}</p></td>
                  <td className="py-3">{t.statuses[o.status]}</td>
                  <td className="py-3 text-xs">{o.paymentMethod === "cod" ? "عند الاستلام" : o.paymentMethod === "card" ? "كارت" : "محفظة"} · {{ unpaid: "لسه", pending: "مستني", paid: "مدفوع", failed: "فشل", refunded: "مرتجع" }[o.paymentStatus]}</td>
                  <td className="py-3 text-end num">{formatEGP(o.total, "ar")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-6 flex gap-3">
        {page > 1 ? <Link className="btn btn-ghost" href={`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(page - 1) })}`}>الأحدث</Link> : null}
        {rows.length === 50 ? <Link className="btn btn-ghost" href={`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(page + 1) })}`}>الأقدم</Link> : null}
      </div>
    </div>
  );
}
