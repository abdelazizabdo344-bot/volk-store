"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconWhatsApp } from "@/components/Icons";
import { getDict } from "@/lib/dictionaries";
import { formatEGP, type Locale } from "@/lib/i18n";
import { normalizeEgPhone } from "@/lib/phone";
import { useCartQuote } from "./Cart";
import { useStore } from "./StoreProvider";

type Zone = { id: number; name: string; fee: number };
type Method = "cod" | "wallet" | "card";
type Errors = Partial<Record<"fullName" | "phone" | "email" | "zoneId" | "area" | "address" | "form", string>>;

export function CheckoutForm({
  locale,
  zones,
  methods,
  freeShippingOver,
  whatsappNumber,
  customer,
}: {
  locale: Locale;
  zones: Zone[];
  methods: Method[];
  freeShippingOver: number | null;
  whatsappNumber: string;
  customer: { name: string; phone: string; email: string } | null;
}) {
  const t = getDict(locale);
  const router = useRouter();
  const { lines, ready, clear } = useStore();
  const [zoneId, setZoneId] = useState<number | null>(null);
  const [method, setMethod] = useState<Method | null>(methods[0] ?? null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const { quote } = useCartQuote(lines, zoneId);

  if (!ready) return <div className="container-x py-24 text-mute">{t.common.loading}</div>;
  if (lines.length === 0)
    return (
      <div className="container-x py-24">
        <h1 className="display text-5xl">{t.checkout.title}</h1>
        <p className="mt-6 text-mute">{t.cart.empty}</p>
        <Link href={`/${locale}/shop`} className="btn btn-solid mt-6">{t.cart.continue}</Link>
      </div>
    );

  const closed = methods.length === 0 || zones.length === 0;
  const problems = quote?.lines.some((l) => l.problem);
  const subtotal = quote?.subtotal ?? lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const shipping = quote?.shippingFee ?? null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data = {
      fullName: String(f.get("fullName") ?? "").trim(),
      phone: String(f.get("phone") ?? "").trim(),
      email: String(f.get("email") ?? "").trim(),
      area: String(f.get("area") ?? "").trim(),
      address: String(f.get("address") ?? "").trim(),
      notes: String(f.get("notes") ?? "").trim(),
    };
    const errs: Errors = {};
    if (data.fullName.length < 3) errs.fullName = t.checkout.errors.name;
    if (!normalizeEgPhone(data.phone)) errs.phone = t.checkout.errors.phone;
    if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) errs.email = t.checkout.errors.email;
    if (!zoneId) errs.zoneId = t.checkout.errors.zone;
    if (data.area.length < 2) errs.area = t.checkout.errors.area;
    if (data.address.length < 8) errs.address = t.checkout.errors.address;
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    if (!method) return;
    setBusy(true);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          zoneId,
          paymentMethod: method,
          locale,
          items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) {
        const code = body?.error?.code as string | undefined;
        const fieldErrs: Errors = {};
        if (code === "validation" && body.error.fields) {
          for (const k of Object.keys(body.error.fields)) fieldErrs[k as keyof Errors] = (t.checkout.errors as Record<string, string>)[body.error.fields[k]] ?? t.checkout.errors.generic;
        } else fieldErrs.form = (code && (t.checkout.errors as Record<string, string>)[code]) || t.checkout.errors.generic;
        setErrors(fieldErrs);
        setBusy(false);
        return;
      }
      clear();
      if (body.redirectUrl) {
        window.location.href = body.redirectUrl;
        return;
      }
      router.push(`/${locale}/order/${body.orderNumber}?t=${body.token}${body.paymentError ? "&pay=failed" : ""}`);
    } catch {
      setErrors({ form: t.checkout.errors.generic });
      setBusy(false);
    }
  }

  const methodLabel: Record<Method, [string, string]> = {
    cod: [t.checkout.cod, t.checkout.codHint],
    wallet: [t.checkout.wallet, t.checkout.walletHint],
    card: [t.checkout.card, t.checkout.cardHint],
  };

  return (
    <div className="container-x pt-10 pb-6">
      <h1 className="display text-5xl sm:text-7xl">{t.checkout.title}</h1>
      {closed ? (
        <div className="mt-10 border border-line p-8 max-w-xl">
          <p>{methods.length === 0 ? t.checkout.noMethods : t.checkout.noZones}</p>
          {whatsappNumber ? (
            <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="btn btn-solid mt-6">
              <IconWhatsApp /> {t.product.whatsapp}
            </a>
          ) : null}
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-10 grid lg:grid-cols-[1fr_420px] gap-10 lg:gap-16 items-start">
          <div className="space-y-12">
            <Section n={1} title={t.checkout.contact}>
              <Field label={t.checkout.fullName} name="fullName" error={errors.fullName} defaultValue={customer?.name} autoComplete="name" />
              <Field label={t.checkout.phone} name="phone" hint={t.checkout.phoneHint} error={errors.phone} defaultValue={customer?.phone} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" />
              <Field label={t.checkout.email} name="email" error={errors.email} defaultValue={customer?.email} type="email" autoComplete="email" dir="ltr" />
            </Section>

            <Section n={2} title={t.checkout.delivery}>
              <div>
                <label className="label" htmlFor="zoneId">{t.checkout.governorate}</label>
                <select
                  id="zoneId"
                  className="field"
                  value={zoneId ?? ""}
                  aria-invalid={!!errors.zoneId}
                  onChange={(e) => setZoneId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">{t.checkout.chooseGovernorate}</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} — {formatEGP(z.fee, locale)}
                    </option>
                  ))}
                </select>
                {errors.zoneId ? <p className="text-sm text-danger mt-1">{errors.zoneId}</p> : null}
              </div>
              <Field label={t.checkout.area} name="area" error={errors.area} autoComplete="address-level2" />
              <Field label={t.checkout.address} name="address" hint={t.checkout.addressHint} error={errors.address} autoComplete="street-address" textarea />
              <Field label={t.checkout.notes} name="notes" textarea />
            </Section>

            <Section n={3} title={t.checkout.payment}>
              <div className="space-y-2" role="radiogroup" aria-label={t.checkout.payment}>
                {methods.map((m) => (
                  <label key={m} className={`flex gap-4 items-start p-4 border-1.5 cursor-pointer transition-colors border ${method === m ? "border-ink bg-white" : "border-line"}`}>
                    <input type="radio" name="paymentMethod" value={m} checked={method === m} onChange={() => setMethod(m)} className="mt-1 size-4 accent-ink" />
                    <span>
                      <span className="block font-semibold">{methodLabel[m][0]}</span>
                      <span className="block text-sm text-mute mt-0.5">{methodLabel[m][1]}</span>
                    </span>
                  </label>
                ))}
              </div>
            </Section>
          </div>

          {/* ---- review ---- */}
          <aside className="bg-bone p-6 lg:sticky lg:top-24">
            <h2 className="display text-2xl">{t.checkout.review}</h2>
            <ul className="mt-5 divide-y divide-line">
              {lines.map((l) => {
                const q = quote?.lines.find((x) => x.variantId === l.variantId);
                return (
                  <li key={l.variantId} className="py-3 flex gap-3">
                    <div className="w-14 aspect-[3/4] bg-paper overflow-hidden shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {l.image ? <img src={l.image} alt="" className="size-full object-cover" /> : null}
                    </div>
                    <div className="flex-1 min-w-0 text-sm">
                      <p className="font-semibold line-clamp-1">{locale === "ar" ? l.nameAr : l.nameEn}</p>
                      <p className="text-mute">
                        {locale === "ar" ? l.colorNameAr : l.colorNameEn} · <span className="num">{l.size}</span> · <span className="num">×{l.quantity}</span>
                      </p>
                      {q?.problem ? <p className="text-danger">{q.problem === "unavailable" ? t.cart.unavailable : t.cart.onlyLeft(q.available)}</p> : null}
                    </div>
                    <p className="text-sm font-semibold num whitespace-nowrap">{formatEGP((q?.unitPrice || l.price) * l.quantity, locale)}</p>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 space-y-2 text-sm border-t border-line pt-4">
              <div className="flex justify-between"><dt>{t.cart.subtotal}</dt><dd className="num">{formatEGP(subtotal, locale)}</dd></div>
              <div className="flex justify-between">
                <dt>{t.cart.shipping}</dt>
                <dd className="num">{shipping === null ? <span className="text-mute">{t.checkout.chooseGovernorate}</span> : shipping === 0 ? t.cart.free : formatEGP(shipping, locale)}</dd>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-line">
                <dt>{t.cart.total}</dt>
                <dd className="num">{formatEGP(subtotal + (shipping ?? 0), locale)}</dd>
              </div>
            </dl>
            {problems ? <p className="mt-4 text-sm text-danger" role="alert">{t.cart.fixProblems} <Link href={`/${locale}/cart`} className="underline">{t.cart.title}</Link></p> : null}
            {errors.form ? <p className="mt-4 text-sm text-danger" role="alert">{errors.form}</p> : null}
            <button className="btn btn-solid w-full mt-6" disabled={busy || problems || !method}>
              {busy ? t.checkout.placing : `${t.checkout.placeOrder}${shipping !== null ? ` · ${formatEGP(subtotal + shipping, locale)}` : ""}`}
            </button>
            <p className="mt-3 text-xs text-mute text-center">{t.checkout.secure}</p>
          </aside>
        </form>
      )}
    </div>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="flex items-center gap-3 mb-6">
        <span className="grid place-items-center size-8 bg-ink text-paper text-sm font-bold num">{n}</span>
        <span className="display text-2xl sm:text-3xl">{title}</span>
      </legend>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}

function Field({
  label,
  name,
  error,
  hint,
  textarea,
  ...rest
}: { label: string; name: string; error?: string; hint?: string; textarea?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `f-${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {textarea ? (
        <textarea id={id} name={name} rows={3} className="field" aria-invalid={!!error} aria-describedby={describedBy} defaultValue={rest.defaultValue as string} autoComplete={rest.autoComplete} />
      ) : (
        <input id={id} name={name} className="field" aria-invalid={!!error} aria-describedby={describedBy} {...rest} />
      )}
      {hint && !error ? <p id={`${id}-hint`} className="text-xs text-mute mt-1">{hint}</p> : null}
      {error ? <p id={`${id}-err`} className="text-sm text-danger mt-1">{error}</p> : null}
    </div>
  );
}
