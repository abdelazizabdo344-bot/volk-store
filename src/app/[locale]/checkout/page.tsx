import type { Metadata } from "next";
import { cookies } from "next/headers";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import type { Locale } from "@/lib/i18n";
import { getCustomer } from "@/server/auth";
import { getShippingZones } from "@/server/orders";
import { getCreditBalance } from "@/server/rewards";
import { getAvailablePaymentMethods, getSettings } from "@/server/settings";

export const metadata: Metadata = { robots: { index: false } };

export default async function CheckoutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [zones, methods, customer, settings, jar] = await Promise.all([getShippingZones(), getAvailablePaymentMethods(), getCustomer(), getSettings(), cookies()]);
  const credit = customer ? await getCreditBalance(customer.id) : 0;
  const refCode = jar.get("volk_ref")?.value ?? "";
  return (
    <CheckoutForm
      locale={locale}
      zones={zones.map((z) => ({ id: z.id, name: locale === "ar" ? z.nameAr : z.nameEn, fee: z.fee! }))}
      methods={methods}
      freeShippingOver={settings.shipping.freeShippingOver}
      whatsappNumber={settings.store.whatsappNumber}
      customer={customer ? { name: customer.name, phone: customer.phone, email: customer.email ?? "" } : null}
      credit={credit}
      initialCode={refCode}
    />
  );
}
