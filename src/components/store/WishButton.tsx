"use client";

import { IconHeart } from "@/components/Icons";
import { getDict } from "@/lib/dictionaries";
import { useStore } from "./StoreProvider";

export function WishButton({ productId, className = "" }: { productId: number; className?: string }) {
  const { wishlist, toggleWish, locale, ready } = useStore();
  const t = getDict(locale);
  const on = ready && wishlist.includes(productId);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWish(productId);
      }}
      aria-pressed={on}
      aria-label={on ? t.wishlist.remove : t.wishlist.add}
      className={`grid place-items-center size-10 transition-transform active:scale-90 ${className}`}
    >
      <IconHeart className="size-5" filled={on} />
    </button>
  );
}
