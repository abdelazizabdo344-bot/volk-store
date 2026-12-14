"use client";
import { useActionState, useMemo, useState } from "react";
import { calcProgram, type ProgramNumbers } from "@/lib/referral-math";
import type { StoreSettings } from "@/lib/settings-defaults";
import { markOrderReturned, saveReferralGlobals, saveReferralProgram, type FormState } from "@/server/actions/admin";
import { AField, FormMessage, SaveButton } from "./FormBits";

const egp = (n: number) => `${n.toLocaleString("ar-EG")} ج.م`;

export function ReferralGlobalsForm({ g }: { g: StoreSettings["productReferral"] }) {
  const [state, action] = useActionState<FormState, FormData>(saveReferralGlobals, undefined);
  return (
    <form action={action} className="grid sm:grid-cols-3 gap-5">
      <AField label="نافذة الإحالة (أيام)" name="referralWindowDays" type="number" min={1} max={400} defaultValue={g.referralWindowDays ?? ""} dir="ltr" hint="اللينك بيفضل متسجل في متصفح المشتري المدة دي" />
      <AField label="مدة الاسترجاع (أيام)" name="returnWindowDays" type="number" min={0} defaultValue={g.returnWindowDays ?? ""} dir="ltr" hint="من يوم التسليم. بعدها الطلب يدخل قايمة المراجعة" />
      <AField label="سقف الرصيد على المنتج (ج.م)" name="creditCap" type="number" min={1} defaultValue={g.creditCap ?? ""} dir="ltr" hint="فاضي = من غير سقف" />
      <label className="sm:col-span-2 flex items-start gap-3 self-center">
        <input type="checkbox" name="creditCashable" defaultChecked={g.creditCashable} className="size-4 accent-ink mt-1" />
        <span>
          <span className="font-semibold">العميل يقدر يسحب رصيده كاش (محفظة أو إنستاباي)</span>
          <span className="block text-xs text-mute">التحويل بيتم يدوي منك. السحب بيرجّع عداد العميل على المنتج من الأول. خد بالك إن الرصيد كده بقى فلوس حقيقية مش خصم.</span>
        </span>
      </label>
      <AField label="أقل مبلغ للسحب (ج.م)" name="minWithdrawal" type="number" min={1} defaultValue={g.minWithdrawal ?? ""} dir="ltr" hint="فاضي = من غير حد أدنى" />
      <p className="sm:col-span-3 text-sm text-mute">الرصيد مش بيتنقل لحساب تاني.</p>
      <div className="sm:col-span-3 flex items-center gap-4"><SaveButton /><FormMessage state={state} /></div>
    </form>
  );
}

type ProgramInit = Omit<ProgramNumbers, "price"> & { enabled: boolean; maxGifts: number | null };

const FIELDS: [keyof ProgramInit, string, string?][] = [
  ["unitCost", "تكلفة المنتج من المصنع (ج.م)"],
  ["packaging", "التغليف (ج.م)"],
  ["shippingCost", "الشحن اللي عليك في كل طلب (ج.م)", "٠ لو العميل بيدفع الشحن كله"],
  ["paymentFee", "رسوم الدفع لكل طلب (ج.م)"],
  ["returnRatePct", "متوسط نسبة المرتجعات (٪)"],
  ["returnCost", "تكلفة المرتجع الواحد (ج.م)", "شحن رايح جاي وأي تلف"],
  ["creditPerOrder", "الرصيد لكل طلب مكتمل (ج.م)"],
  ["ordersForGift", "عدد الطلبات المطلوبة للهدية"],
  ["maxGifts", "أقصى عدد هدايا لكل عميل", "فاضي = من غير حد"],
];

const toNum = (v: string) => (v.trim() === "" ? null : Number(v));

export function ReferralProgramForm({ productId, price, init, creditCap }: { productId: number; price: number; init: ProgramInit; creditCap: number | null }) {
  const [state, action] = useActionState<FormState, FormData>(saveReferralProgram, undefined);
  const [v, setV] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {};
    for (const [k] of FIELDS) o[k] = init[k] === null || init[k] === undefined ? "" : String(init[k]);
    o.giftShippingCost = init.giftShippingCost === null ? "" : String(init.giftShippingCost);
    o.giftShippingPayer = init.giftShippingPayer;
    return o;
  });
  const calc = useMemo(
    () =>
      calcProgram(
        {
          price,
          unitCost: toNum(v.unitCost),
          packaging: toNum(v.packaging),
          shippingCost: toNum(v.shippingCost),
          returnRatePct: toNum(v.returnRatePct),
          returnCost: toNum(v.returnCost),
          paymentFee: toNum(v.paymentFee),
          creditPerOrder: toNum(v.creditPerOrder),
          ordersForGift: toNum(v.ordersForGift),
          giftShippingPayer: v.giftShippingPayer === "brand" ? "brand" : "customer",
          giftShippingCost: toNum(v.giftShippingCost),
        },
        { creditCap },
      ),
    [v, price, creditCap],
  );
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((o) => ({ ...o, [k]: e.target.value }));
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="productId" value={productId} />
      <p className="text-sm">سعر البيع: <span className="num font-semibold">{egp(price)}</span> <span className="text-mute">(من صفحة المنتج)</span></p>
      <div className="grid sm:grid-cols-3 gap-5">
        {FIELDS.map(([k, label, hint]) => (
          <AField key={k} label={label} name={k} type="number" min={0} value={v[k]} onChange={set(k)} dir="ltr" hint={hint} />
        ))}
        <div>
          <label className="label" htmlFor={`gsp-${productId}`}>مين يدفع شحن الهدية</label>
          <select id={`gsp-${productId}`} name="giftShippingPayer" value={v.giftShippingPayer} onChange={set("giftShippingPayer")} className="field">
            <option value="customer">العميل (حسب محافظته)</option>
            <option value="brand">أنا</option>
          </select>
        </div>
        {v.giftShippingPayer === "brand" ? (
          <AField label="تكلفة شحن الهدية عليك (ج.م)" name="giftShippingCost" type="number" min={0} value={v.giftShippingCost} onChange={set("giftShippingCost")} dir="ltr" />
        ) : (
          <input type="hidden" name="giftShippingCost" value={v.giftShippingCost} />
        )}
      </div>

      <div className="bg-bone p-4 text-sm space-y-1" data-calc>
        <p className="font-bold">الحاسبة</p>
        {calc.missing.length ? (
          <p className="text-mute">املا كل الأرقام عشان الحاسبة تشتغل. البرنامج مقفول لحد ما تتملا.</p>
        ) : (
          <>
            <p>خسارة المرتجعات لكل طلب: <span className="num">{egp(calc.returnLoss!)}</span></p>
            <p>صافي الطلب: <span className="num font-semibold" data-net>{egp(calc.net!)}</span></p>
            <p>تكلفة الهدية عليك: <span className="num">{egp(calc.giftCost!)}</span></p>
            {calc.minOrders !== null ? <p>أقل عدد طلبات يغطي الهدية: <span className="num font-semibold" data-min-orders>{calc.minOrders}</span></p> : null}
            {calc.margin !== null ? <p>الهامش بعد الهدية: <span className="num">{egp(calc.margin)}</span></p> : null}
            {calc.worstCase !== null ? <p>أسوأ حالة (كل الطلبات برصيد + مرتجع): <span className={`num ${calc.worstCase < 0 ? "text-danger font-semibold" : ""}`}>{egp(calc.worstCase)}</span></p> : null}
          </>
        )}
        {calc.errors.map((e) => <p key={e} className="text-danger font-semibold">{e}</p>)}
        {calc.warnings.map((w) => <p key={w} className="text-danger">{w}</p>)}
      </div>

      <label className="flex items-center gap-3">
        <input type="checkbox" name="enabled" defaultChecked={init.enabled} className="size-4 accent-ink" />
        <span className="font-semibold">شارك واكسب شغال على المنتج ده</span>
      </label>
      <div className="flex items-center gap-4"><SaveButton /><FormMessage state={state} /></div>
    </form>
  );
}

export function ReturnedForm({ id }: { id: number }) {
  const [state, action] = useActionState<FormState, FormData>(markOrderReturned, undefined);
  return (
    <form
      action={action}
      className="mt-4 space-y-2"
      onSubmit={(e) => {
        if (!confirm("تسجيل مرتجع: الطلب مش هيتحسب لصاحب اللينك، والرصيد اللي اتصرف فيه هيرجع. متأكد؟")) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="returned" value="1" />
      <SaveButton label="سجّل إن الطلب رجع" className="w-full btn-ghost" />
      <FormMessage state={state} okText="اتسجل مرتجع" />
    </form>
  );
}
