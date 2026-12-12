import { and, eq, isNull, sql } from "drizzle-orm";
import Link from "next/link";
import { db, schema } from "@/lib/db";
import { formatEGP } from "@/lib/i18n";
import { requireAdmin } from "@/server/auth";
import { paymentProviderStatus } from "@/server/payments";
import { getSettings } from "@/server/settings";

export const metadata = { title: "الرئيسية" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requireAdmin();
  const { denied } = await searchParams;
  const [settings, [counts], [{ unpriced }], [{ testProducts }], [{ testOrders }]] = await Promise.all([
    getSettings(),
    db.execute<{ active: number; drafts: number; pending: number; today_total: number; low: number }>(sql`
      select
        (select count(*)::int from products where status = 'active') as active,
        (select count(*)::int from products where status = 'draft') as drafts,
        (select count(*)::int from orders where status = 'pending_review' and is_test = false) as pending,
        (select coalesce(sum(total),0)::int from orders where status <> 'cancelled' and is_test = false and created_at >= date_trunc('day', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo') as today_total,
        (select count(*)::int from variants v join products p on p.id = v.product_id where p.status = 'active' and v.stock between 1 and 3) as low
    `).then((r) => r.rows),
    db.select({ unpriced: sql<number>`count(*)::int` }).from(schema.shippingZones).where(and(eq(schema.shippingZones.active, true), isNull(schema.shippingZones.fee))),
    db.select({ testProducts: sql<number>`count(*)::int` }).from(schema.products).where(eq(schema.products.isTest, true)),
    db.select({ testOrders: sql<number>`count(*)::int` }).from(schema.orders).where(eq(schema.orders.isTest, true)),
  ]);
  const prov = paymentProviderStatus();
  const checklist: [boolean, string, string][] = [
    [counts.active > 0, "انشر أول منتج", "/admin/products/new"],
    [unpriced < 27, "حط سعر الشحن للمحافظات اللي بتوصلها", "/admin/settings#shipping"],
    [!!settings.store.whatsappNumber, "ضيف رقم واتساب البراند", "/admin/settings#store"],
    [!!settings.home.heroImage || !!settings.home.heroVideo, "ارفع صورة أو فيديو الواجهة", "/admin/settings#home"],
    [prov.card || prov.wallet, "اربط Paymob للكروت والمحافظ (اختياري)", "/admin/settings#payments"],
    [testProducts === 0 && testOrders === 0, "امسح بيانات التجربة قبل الإطلاق", "/admin/products"],
  ];
  return (
    <div className="space-y-12">
      {denied ? <p className="text-danger" role="alert">الصفحة دي لصاحب المتجر بس.</p> : null}
      <h1 className="display text-4xl">أهلاً، {admin.name}</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ["طلبات مستنية مراجعة", String(counts.pending), "/admin/orders?status=pending_review"],
          ["مبيعات النهارده", formatEGP(counts.today_total, "ar"), "/admin/orders"],
          ["منتجات منشورة", `${counts.active}${counts.drafts ? ` (+${counts.drafts} مسودة)` : ""}`, "/admin/products"],
          ["مقاسات قربت تخلص", String(counts.low), "/admin/products"],
        ].map(([label, value, href]) => (
          <Link key={label} href={href} className="border border-line p-4 hover:border-ink">
            <p className="text-xs text-mute">{label}</p>
            <p className="mt-2 text-2xl font-bold num">{value}</p>
          </Link>
        ))}
      </div>
      <section>
        <h2 className="eyebrow text-mute">قبل الإطلاق</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {checklist.map(([done, label, href]) => (
            <li key={label}>
              <Link href={href} className="flex items-center gap-3 py-3">
                <span className={`size-5 grid place-items-center border ${done ? "bg-ink border-ink text-paper" : "border-line"}`} aria-hidden>{done ? "✓" : ""}</span>
                <span className={done ? "text-mute line-through" : ""}>{label}</span>
              </Link>
            </li>
          ))}
        </ul>
        {testProducts + testOrders > 0 ? (
          <p className="mt-3 text-sm text-mute">
            فيه {testProducts} منتج تجريبي و{testOrders} طلب تجريبي. امسحهم بالأمر: <code dir="ltr">npm run test-data:clear</code>
          </p>
        ) : null}
      </section>
    </div>
  );
}
