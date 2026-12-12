"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import type { ProductCardData } from "@/server/catalog";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

export function WishlistView({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { wishlist, ready } = useStore();
  const [items, setItems] = useState<ProductCardData[] | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (!wishlist.length) return setItems([]);
    const ctrl = new AbortController();
    fetch(`/api/products?ids=${wishlist.join(",")}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setItems(d.items))
      .catch(() => {});
    return () => ctrl.abort();
  }, [wishlist, ready]);
  if (items === null) return <p className="text-mute">{t.common.loading}</p>;
  if (!items.length)
    return (
      <div>
        <p className="text-mute max-w-md">{t.wishlist.empty}</p>
        <Link href={`/${locale}/shop`} className="btn btn-solid mt-6">{t.home.shopNow}</Link>
      </div>
    );
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-5">
      {items.map((p) => <ProductCard key={p.id} p={p} locale={locale} />)}
    </div>
  );
}
