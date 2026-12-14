import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderUpdateForm } from "@/components/admin/OrderUpdateForm";
import { ReturnedForm } from "@/components/admin/ReferralForms";
import { db, schema } from "@/lib/db";
import { getDict } from "@/lib/dictionaries";
import { formatDate, formatEGP } from "@/lib/i18n";
import { requireAdmin } from "@/server/auth";

export const metadata = { title: "طلب" };
const t = getDict("ar");
const PAY: Record<string, string> = { unpaid: "لسه ما اتدفعش", pending: "مستني الدفع", paid: "مدفوع", failed: "الدفع فشل", refunded: "اترد" };

export default async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id), with: { items: true, events: { orderBy: [asc(schema.orderEvents.createdAt)] } } });
  if (!o) notFound();
  const wa = `https://wa.me/2${o.phone}`;
  const refLink = o.referralLinkId
    ? await db
        .select({ code: schema.referralLinks.code, owner: schema.customers.name, phone: schema.customers.phone })
        .from(schema.referralLinks)
        .innerJoin(schema.customers, eq(schema.customers.id, schema.referralLinks.customerId))
        .where(eq(schema.referralLinks.id, o.referralLinkId))
        .then((r) => r[0])
    : null;
  const REF_STATE: Record<string, string> = { pending: "لسه ما اتحسبش", credited: "اتحسب والرصيد نزل", rejected: "اترفض", void: "مش هيتحسب (اتلغى أو رجع)" };
  return (
    <div>
      <Link href="/admin/orders" className="text-sm text-mute">→ الطلبات</Link>
      <div className="mt-2 flex flex-wrap items-baseline gap-3">
        <h1 className="latin-display text-4xl" dir="ltr">{o.orderNumber}</h1>
        {o.isTest ? <span className="text-xs bg-danger text-paper px-2">طلب تجربة</span> : null}
        <span className="text-mute text-sm">{formatDate(o.createdAt, "ar")}</span>
      </div>
      <div className="mt-8 grid lg:grid-cols-[1fr_380px] gap-10 items-start">
        <div className="space-y-10">
          <section className="grid sm:grid-cols-2 gap-6 text-sm">
            <div>
              <h2 className="eyebrow text-mute">العميل</h2>
              <p className="mt-2 font-semibold">{o.fullName}</p>
              <p className="num" dir="ltr">{o.phone}</p>
              {o.email ? <p dir="ltr">{o.email}</p> : null}
              <div className="mt-2 flex gap-3">
                <a href={`tel:${o.phone}`} className="underline">اتصل</a>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="underline">واتساب</a>
              </div>
            </div>
            <div>
              <h2 className="eyebrow text-mute">العنوان</h2>
              <p className="mt-2">{o.governorate} · {o.area}</p>
              <p>{o.address}</p>
              {o.notes ? <p className="mt-2 bg-bone p-2"><span className="text-mute">ملاحظات: </span>{o.notes}</p> : null}
            </div>
            <div>
              <h2 className="eyebrow text-mute">الدفع</h2>
              <p className="mt-2">{o.paymentMethod === "cod" ? "الدفع عند الاستلام" : o.paymentMethod === "card" ? "كارت (Paymob)" : "محفظة (Paymob)"}</p>
              <p className="font-semibold">{PAY[o.paymentStatus]}</p>
              {o.paymentReference ? <p className="text-xs text-mute num" dir="ltr">ref {o.paymentReference}</p> : null}
            </div>
            <div>
              <h2 className="eyebrow text-mute">الحالة</h2>
              <p className="mt-2 font-semibold">{t.statuses[o.status]}</p>
              {o.trackingNumber ? <p className="text-xs">{o.courier} · <span className="num">{o.trackingNumber}</span></p> : null}
            </div>
          </section>
          <section>
            <h2 className="eyebrow text-mute">القطع</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {o.items.map((it) => (
                <li key={it.id} className="py-3 flex gap-3 items-center text-sm">
                  <div className="w-12 aspect-[3/4] bg-bone overflow-hidden shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {it.imageUrl ? <img src={it.imageUrl} alt="" className="size-full object-cover" /> : null}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">{it.nameAr}</p>
                    <p className="text-mute">{it.colorNameAr} · <span className="num">{it.size}</span> · <span className="num">×{it.quantity}</span></p>
                  </div>
                  <p className="num">{formatEGP(it.unitPrice * it.quantity, "ar")}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 text-sm max-w-xs ms-auto space-y-1">
              <div className="flex justify-between"><dt>المنتجات</dt><dd className="num">{formatEGP(o.subtotal, "ar")}</dd></div>
              <div className="flex justify-between"><dt>الشحن</dt><dd className="num">{formatEGP(o.shippingFee, "ar")}</dd></div>
              {o.discountAmount ? (
                <div className="flex justify-between"><dt>{o.referrerId ? "خصم كود صاحب" : "كود خصم"} <span className="num" dir="ltr">{o.discountCode}</span></dt><dd className="num">−<bdi>{formatEGP(o.discountAmount, "ar")}</bdi></dd></div>
              ) : null}
              {o.linkCreditUsed ? (
                <div className="flex justify-between"><dt>{o.isGift ? "هدية (شارك واكسب)" : "رصيد المنتج"}</dt><dd className="num">−<bdi>{formatEGP(o.linkCreditUsed, "ar")}</bdi></dd></div>
              ) : null}
              {o.creditUsed ? (
                <div className="flex justify-between"><dt>رصيد العميل</dt><dd className="num">−<bdi>{formatEGP(o.creditUsed, "ar")}</bdi></dd></div>
              ) : null}
              <div className="flex justify-between font-bold"><dt>الإجمالي</dt><dd className="num">{formatEGP(o.total, "ar")}</dd></div>
            </dl>
            {o.referrerId ? (
              <p className="mt-3 text-sm bg-bone p-2">
                الطلب ده جاي بكود إحالة. صاحب الكود هياخد <span className="num">{formatEGP(o.referralReward, "ar")}</span> رصيد
                {o.referralRewardedAt ? " (اتضافت خلاص)." : " لما حالة الطلب تبقى «تم التسليم»."}
              </p>
            ) : null}
          </section>
          {refLink && o.referralState ? (
            <section className="text-sm bg-bone p-3 space-y-1" data-ref-state={o.referralState}>
              <p>
                جاي من لينك <span className="num" dir="ltr">{refLink.code}</span> بتاع {refLink.owner} <span className="num" dir="ltr">{refLink.phone}</span>.
                الرصيد عند الاكتمال: <span className="num">{formatEGP(o.referralCredit, "ar")}</span>.
              </p>
              <p className="font-semibold">{REF_STATE[o.referralState]}</p>
              {o.referralFlags.includes("same_address") ? <p className="text-danger">⚠ نفس عنوان طلب تاني على اللينك أو عنوان صاحب اللينك</p> : null}
            </section>
          ) : null}
          {o.returnedAt ? <p className="text-sm font-semibold text-danger">الطلب رجع ({formatDate(o.returnedAt, "ar")})</p> : null}
          <section>
            <h2 className="eyebrow text-mute">السجل</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {o.events.map((e) => (
                <li key={e.id} className="flex flex-wrap gap-x-3">
                  <span className="text-mute num">{formatDate(e.createdAt, "ar")}</span>
                  <span className="font-semibold">{t.statuses[e.status]}</span>
                  <span className="text-mute">{e.actor}</span>
                  {e.note ? <span>· {e.note}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="border border-line p-5 lg:sticky lg:top-6">
          <OrderUpdateForm order={o} />
          {o.status === "delivered" && !o.returnedAt ? <ReturnedForm id={o.id} /> : null}
        </aside>
      </div>
    </div>
  );
}
