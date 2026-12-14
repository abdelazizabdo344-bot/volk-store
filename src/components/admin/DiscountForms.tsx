"use client";
import { useActionState } from "react";
import { adjustCustomerCredit, createDiscountCode, type FormState } from "@/server/actions/admin";
import { AField, FormMessage, SaveButton } from "./FormBits";

export function NewDiscountForm() {
  const [state, action] = useActionState<FormState, FormData>(createDiscountCode, undefined);
  return (
    <form action={action} className="grid sm:grid-cols-3 gap-5">
      <AField label="الكود" name="code" required dir="ltr" placeholder="LAUNCH10" className="field uppercase" />
      <div>
        <label className="label" htmlFor="kind">نوع الخصم</label>
        <select id="kind" name="kind" className="field" defaultValue="percent">
          <option value="percent">نسبة ٪</option>
          <option value="fixed">مبلغ ثابت (ج.م)</option>
        </select>
      </div>
      <AField label="القيمة" name="value" type="number" min={1} required dir="ltr" />
      <AField label="أقل قيمة للطلب (ج.م)" name="minSubtotal" type="number" min={1} dir="ltr" hint="اختياري" />
      <AField label="عدد مرات الاستخدام الكلي" name="maxUses" type="number" min={1} dir="ltr" hint="فاضي = من غير حد" />
      <label className="flex items-center gap-3 self-center">
        <input type="checkbox" name="oncePerCustomer" defaultChecked className="size-4 accent-ink" />
        <span className="text-sm">مرة واحدة لكل رقم موبايل</span>
      </label>
      <AField label="يبدأ يوم" name="startsAt" type="date" dir="ltr" hint="اختياري" />
      <AField label="ينتهي يوم" name="endsAt" type="date" dir="ltr" hint="اختياري، بيخلص آخر اليوم" />
      <div className="sm:col-span-3 flex items-center gap-4"><SaveButton label="اعمل الكود" /><FormMessage state={state} okText="الكود اتعمل" /></div>
    </form>
  );
}

export function CreditAdjustForm() {
  const [state, action] = useActionState<FormState, FormData>(adjustCustomerCredit, undefined);
  return (
    <form action={action} className="grid sm:grid-cols-3 gap-5">
      <AField label="موبايل العميل" name="phone" type="tel" dir="ltr" placeholder="010xxxxxxxx" required />
      <AField label="المبلغ (ج.م)" name="amount" type="number" dir="ltr" hint="بالسالب علشان تخصم، مثلاً ‎-50" required />
      <AField label="السبب (العميل بيشوفه)" name="note" hint="اختياري" />
      <div className="sm:col-span-3 flex items-center gap-4"><SaveButton label="عدّل الرصيد" /><FormMessage state={state} okText="الرصيد اتعدل" /></div>
    </form>
  );
}
