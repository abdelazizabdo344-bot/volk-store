import type { Metadata } from "next";
import { CartPageView } from "@/components/store/CartPageView";
import type { Locale } from "@/lib/i18n";

export const metadata: Metadata = { robots: { index: false } };

export default async function CartPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return <CartPageView locale={locale} />;
}
