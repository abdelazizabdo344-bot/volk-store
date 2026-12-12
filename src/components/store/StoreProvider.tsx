"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

export type CartLine = {
  variantId: number;
  quantity: number;
  /** Display snapshot only; prices and stock are always re-checked by the server */
  slug: string;
  nameAr: string;
  nameEn: string;
  size: string;
  colorNameAr: string;
  colorNameEn: string;
  price: number;
  image: string | null;
  maxQty: number;
};

type Ctx = {
  locale: Locale;
  lines: CartLine[];
  count: number;
  add: (line: CartLine) => void;
  setQty: (variantId: number, qty: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  bumpKey: number;
  wishlist: number[];
  toggleWish: (productId: number) => void;
  ready: boolean;
};

const StoreCtx = createContext<Ctx | null>(null);
const CART_KEY = "volk_cart_v1";
const WISH_KEY = "volk_wish_v1";

export function StoreProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bumpKey, setBumpKey] = useState(0);

  useEffect(() => {
    try {
      setLines(JSON.parse(localStorage.getItem(CART_KEY) || "[]"));
      setWishlist(JSON.parse(localStorage.getItem(WISH_KEY) || "[]"));
    } catch {
      /* corrupted storage: start empty */
    }
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) setLines(JSON.parse(e.newValue || "[]"));
      if (e.key === WISH_KEY) setWishlist(JSON.parse(e.newValue || "[]"));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(lines));
  }, [lines, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  }, [wishlist, ready]);

  const add = useCallback((line: CartLine) => {
    setLines((prev) => {
      const found = prev.find((l) => l.variantId === line.variantId);
      if (found) {
        return prev.map((l) =>
          l.variantId === line.variantId ? { ...line, quantity: Math.min(l.quantity + line.quantity, line.maxQty, 20) } : l,
        );
      }
      return [...prev, { ...line, quantity: Math.min(line.quantity, line.maxQty, 20) }];
    });
    setBumpKey((k) => k + 1);
  }, []);

  const setQty = useCallback((variantId: number, qty: number) => {
    setLines((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.max(1, Math.min(qty, 20)) } : l)));
  }, []);
  const remove = useCallback((variantId: number) => setLines((prev) => prev.filter((l) => l.variantId !== variantId)), []);
  const clear = useCallback(() => setLines([]), []);
  const toggleWish = useCallback(
    (id: number) => setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev].slice(0, 100))),
    [],
  );

  const value = useMemo<Ctx>(
    () => ({
      locale,
      lines,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      add,
      setQty,
      remove,
      clear,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      bumpKey,
      wishlist,
      toggleWish,
      ready,
    }),
    [locale, lines, add, setQty, remove, clear, drawerOpen, bumpKey, wishlist, toggleWish, ready],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}
