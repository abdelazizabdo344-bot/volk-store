"use client";
import { useActionState } from "react";
import { updateOrder, type FormState } from "@/server/actions/admin";
import { FormMessage, SaveButton } from "./FormBits";

const STATUSES: [string, string][] = [
  ["pending_review", "قيد المراجعة"], ["confirmed", "تم التأكيد"], ["preparing", "قيد التجهيز"],
  ["shipped", "تم الشحن"], ["delivered", "تم التسليم"], ["cancelled", "ملغي (المخزون بيرجع)"],
];

export function OrderUpdateForm({ order }: { order: { id: number; status: string; courier: string | null; trackingNumber: string | null; paymentMethod: string; paymentStatus: string } }) {
  const [state, action] = useActionState<FormState, FormData>(updateOrder, undefined);
  const locked = order.status === "cancelled";
  return (
    <form action={action} className="space-y-4" onSubmit={(e) => {
      const s = (e.currentTarget.elements.namedItem("status") as HTMLSelectElement).value;
      if (s === "cancelled" && order.status !== "cancelled" && !confirm("إلغاء الطلب هيرجّع القطع للمخزون ومش هينفع يترجع. متأكد؟")) e.preventDefault();
    }}>
      <input type="hidden" name="id" value={order.id} />
      <div>
        <label className="label" htmlFor="status">حالة الطلب</label>
        <select id="status" name="status" defaultValue={order.status} disabled={locked} className="field">
          {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {locked ? <input type="hidden" name="status" value="cancelled" /> : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="courier">شركة الشحن</label>
          <input id="courier" name="courier" list="couriers" defaultValue={order.courier ?? ""} className="field" placeholder="Bosta" />
          <datalist id="couriers"><option value="Bosta" /><option value="Aramex" /><option value="J&T Express" /><option value="Mylerz" /><option value="R2S" /></datalist>
        </div>
        <div>
          <label className="label" htmlFor="trackingNumber">رقم الشحنة</label>
          <input id="trackingNumber" name="trackingNumber" defaultValue={order.trackingNumber ?? ""} className="field num" dir="ltr" />
        </div>
      </div>
      {order.paymentMethod === "cod" ? (
        <div>
          <label className="label" htmlFor="paymentStatus">الفلوس</label>
          <select id="paymentStatus" name="paymentStatus" defaultValue={order.paymentStatus} className="field">
            <option value="unpaid">لسه ما اتحصلتش</option>
            <option value="paid">اتحصلت</option>
            <option value="refunded">اترجعت للعميل</option>
          </select>
        </div>
      ) : order.paymentStatus === "paid" ? (
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="paymentStatus" value="refunded" className="accent-ink" /> سجّل إن المبلغ اترد (بعد ما ترده من Paymob)</label>
      ) : null}
      <div>
        <label className="label" htmlFor="note">ملاحظة داخلية (اختياري)</label>
        <input id="note" name="note" className="field" maxLength={300} />
      </div>
      <div className="flex items-center gap-4"><SaveButton label="تحديث الطلب" /><FormMessage state={state} okText="اتحدّث" /></div>
    </form>
  );
}
