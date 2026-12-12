import type { Metadata } from "next";
import { WishlistView } from "@/components/store/WishlistView";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

export const metadata: Metadata = { robots: { index: false } };

export default async function WishlistPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getDict(locale);
  return (
    <div className="container-x pt-12">
      <h1 className="display text-5xl sm:text-6xl mb-10">{t.wishlist.title}</h1>
      <WishlistView locale={locale} />
    </div>
  );
}
