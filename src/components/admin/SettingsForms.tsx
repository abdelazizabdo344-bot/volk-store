"use client";
import { useActionState } from "react";
import type { StoreSettings } from "@/lib/settings-defaults";
import { saveCategory, saveHomeSettings, savePaymentSettings, saveShippingSettings, saveStoreSettings, type FormState } from "@/server/actions/admin";
import { AField, FormMessage, SaveButton } from "./FormBits";

function Card({ id, title, children, note }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="border border-line p-5 sm:p-6 scroll-mt-6">
      <h2 className="font-bold text-lg">{title}</h2>
      {note ? <p className="mt-1 text-sm text-mute">{note}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Footer({ state }: { state: FormState }) {
  return <div className="mt-6 flex items-center gap-4"><SaveButton /><FormMessage state={state} /></div>;
}

export function StoreForm({ s }: { s: StoreSettings }) {
  const [state, action] = useActionState<FormState, FormData>(saveStoreSettings, undefined);
  return (
    <Card id="store" title="بيانات المتجر والسوشيال" note="لينكات السوشيال بتظهر في الفوتر بس لما تكتبها.">
      <form action={action} className="grid sm:grid-cols-2 gap-5">
        <AField label="رقم واتساب البراند" name="whatsappNumber" defaultValue={s.store.whatsappNumber} dir="ltr" placeholder="2010xxxxxxxx" hint="بكود مصر 20 ومن غير +. زرار «اطلب على واتساب» بيظهر بس لما الرقم يتكتب." />
        <AField label="إيميل التواصل" name="email" type="email" defaultValue={s.store.email} dir="ltr" />
        <AField label="شريط الإعلان (عربي)" name="announcementAr" defaultValue={s.store.announcementAr} hint="سيبه فاضي علشان يختفي" />
        <AField label="شريط الإعلان (إنجليزي)" name="announcementEn" defaultValue={s.store.announcementEn} dir="ltr" />
        <AField label="Instagram" name="instagram" defaultValue={s.social.instagram} dir="ltr" placeholder="https://instagram.com/..." />
        <AField label="Facebook" name="facebook" defaultValue={s.social.facebook} dir="ltr" placeholder="https://facebook.com/..." />
        <AField label="TikTok" name="tiktok" defaultValue={s.social.tiktok} dir="ltr" placeholder="https://tiktok.com/@..." />
        <div className="sm:col-span-2"><Footer state={state} /></div>
      </form>
    </Card>
  );
}

export function PaymentsForm({ s, providers }: { s: StoreSettings; providers: { card: boolean; wallet: boolean } }) {
  const [state, action] = useActionState<FormState, FormData>(savePaymentSettings, undefined);
  const row = (name: "cod" | "wallet" | "card", label: string, connected: boolean, hint: string) => (
    <label className={`flex items-start gap-3 py-3 ${connected ? "" : "opacity-60"}`}>
      <input type="checkbox" name={name} defaultChecked={s.payments[name] && connected} disabled={!connected} className="size-4 mt-1 accent-ink" />
      <span>
        <span className="font-semibold">{label}</span>
        <span className="block text-xs text-mute">{connected ? hint : "مش متوصل. محتاج حساب Paymob ومفاتيحه في إعدادات السيرفر الأول."}</span>
      </span>
    </label>
  );
  return (
    <Card id="payments" title="طرق الدفع" note="العميل بيشوف بس الطرق اللي متفعلة هنا ومتوصلة فعلاً.">
      <form action={action} className="divide-y divide-line">
        {row("cod", "الدفع عند الاستلام", true, "شغال من غير أي ربط.")}
        {row("wallet", "المحافظ الإلكترونية (فودافون كاش وغيرها)", providers.wallet, "عن طريق Paymob.")}
        {row("card", "كروت فيزا وماستركارد وميزة", providers.card, "عن طريق Paymob.")}
        <Footer state={state} />
      </form>
    </Card>
  );
}

export function ShippingForm({ zones, freeOver }: { zones: { id: number; nameAr: string; fee: number | null; active: boolean }[]; freeOver: number | null }) {
  const [state, action] = useActionState<FormState, FormData>(saveShippingSettings, undefined);
  return (
    <Card id="shipping" title="الشحن" note="المحافظة اللي من غير سعر مش بتظهر للعميل وقت الطلب. اكتب ٠ لو الشحن ليها مجاني.">
      <form action={action}>
        <AField label="شحن مجاني للطلبات اللي فوق (ج.م)" name="freeShippingOver" type="number" min={1} defaultValue={freeOver ?? ""} dir="ltr" hint="سيبه فاضي لو مفيش شحن مجاني" />
        <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
          {zones.map((z) => (
            <div key={z.id} className="flex items-center gap-2 py-1">
              <input type="checkbox" name={`active_${z.id}`} defaultChecked={z.active} aria-label={`بنوصل ${z.nameAr}`} className="size-4 accent-ink" />
              <span className="flex-1 text-sm">{z.nameAr}</span>
              <input name={`fee_${z.id}`} type="number" min={0} step={1} defaultValue={z.fee ?? ""} placeholder="—" aria-label={`سعر الشحن ${z.nameAr}`} className="field h-9 w-24 text-center num" dir="ltr" />
            </div>
          ))}
        </div>
        <Footer state={state} />
      </form>
    </Card>
  );
}

export function HomeForm({ s }: { s: StoreSettings }) {
  const [state, action] = useActionState<FormState, FormData>(saveHomeSettings, undefined);
  return (
    <Card id="home" title="الصفحة الرئيسية" note="لو مفيش صورة أو فيديو للواجهة، الصفحة بتعرض اللوجو كبير بدلها.">
      <form action={action} className="grid sm:grid-cols-2 gap-5">
        <AField label="عنوان الواجهة (عربي)" name="heroTitleAr" defaultValue={s.home.heroTitleAr} />
        <AField label="عنوان الواجهة (إنجليزي)" name="heroTitleEn" defaultValue={s.home.heroTitleEn} dir="ltr" />
        <AField label="سطر تحت العنوان (عربي)" name="heroSubtitleAr" defaultValue={s.home.heroSubtitleAr} />
        <AField label="سطر تحت العنوان (إنجليزي)" name="heroSubtitleEn" defaultValue={s.home.heroSubtitleEn} dir="ltr" />
        <div>
          <label className="label" htmlFor="heroImage">صورة الواجهة</label>
          {s.home.heroImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.home.heroImage} alt="" className="mb-2 h-28 object-cover" />
          ) : null}
          <input id="heroImage" name="heroImage" type="file" accept="image/jpeg,image/png,image/webp" className="block text-sm" />
          {s.home.heroImage ? <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" name="removeHero" className="accent-ink" /> شيل الصورة</label> : null}
        </div>
        <AField label="فيديو الواجهة (لينك mp4 بيبدأ بـ https)" name="heroVideo" defaultValue={s.home.heroVideo} dir="ltr" hint="اختياري. بيشتغل صامت ومتكرر، والصورة بتظهر لحد ما يحمّل." />
        <div className="sm:col-span-2">
          <p className="label">صور الحملة (Editorial)</p>
          {s.home.editorialImages.length ? (
            <ul className="mb-3 flex flex-wrap gap-3">
              {s.home.editorialImages.map((u) => (
                <li key={u} className="text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-24 w-20 object-cover" />
                  <label className="mt-1 flex items-center gap-1"><input type="checkbox" name="removeEditorial" value={u} className="accent-ink" /> شيل</label>
                </li>
              ))}
            </ul>
          ) : null}
          <input name="editorial" type="file" accept="image/jpeg,image/png,image/webp" multiple className="block text-sm" aria-label="ارفع صور الحملة" />
          <p className="mt-1 text-xs text-mute">لحد ٨ صور. القسم ده بيظهر في الرئيسية بس لما يكون فيه صور.</p>
        </div>
        <label className="sm:col-span-2 flex items-start gap-3">
          <input type="checkbox" name="newsletter" defaultChecked={s.newsletter.enabled} className="size-4 mt-1 accent-ink" />
          <span><span className="font-semibold">إظهار الاشتراك في النشرة البريدية</span><span className="block text-xs text-mute">بيجمع الإيميلات بس، ومش بيبعت حاجة. فعّله لما يكون عندك خدمة إرسال (زي Mailchimp أو Brevo) هتربطها.</span></span>
        </label>
        <div className="sm:col-span-2"><Footer state={state} /></div>
      </form>
    </Card>
  );
}

export function CategoryForm({ c }: { c: { id: number; nameAr: string; nameEn: string; imageUrl: string | null } }) {
  const [state, action] = useActionState<FormState, FormData>(saveCategory, undefined);
  return (
    <form action={action} className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end py-4 border-b border-line">
      <input type="hidden" name="id" value={c.id} />
      <AField label="الاسم بالعربي" name="nameAr" defaultValue={c.nameAr} />
      <AField label="بالإنجليزي" name="nameEn" defaultValue={c.nameEn} dir="ltr" />
      <div className="text-xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.imageUrl ? <img src={c.imageUrl} alt="" className="h-16 w-14 object-cover mb-1" /> : null}
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp" aria-label={`صورة قسم ${c.nameAr}`} className="block w-48" />
        {c.imageUrl ? <label className="flex items-center gap-1 mt-1"><input type="checkbox" name="removeImage" className="accent-ink" /> شيل الصورة</label> : null}
      </div>
      <div className="sm:col-span-3 flex items-center gap-4"><SaveButton /><FormMessage state={state} /></div>
    </form>
  );
}
