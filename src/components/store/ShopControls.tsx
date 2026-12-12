"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { IconClose, IconFilter, IconSearch } from "@/components/Icons";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

type Facets = {
  sizes: string[];
  colors: { key: string; hex: string; nameAr: string; nameEn: string }[];
  priceMin: number | null;
  priceMax: number | null;
};

export function ShopControls({ locale, facets, total }: { locale: Locale; facets: Facets; total: number }) {
  const t = getDict(locale);
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(sp.get("q") ?? "");

  const update = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    mut(p);
    p.delete("page");
    start(() => router.replace(`${pathname}?${p.toString()}`, { scroll: false }));
  };

  // instant search: update results as the user types
  useEffect(() => {
    if ((sp.get("q") ?? "") === q) return;
    const id = setTimeout(() => update((p) => (q.trim() ? p.set("q", q.trim()) : p.delete("q"))), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const list = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  const toggle = (k: string, v: string) =>
    update((p) => {
      const cur = new Set(list(k));
      if (cur.has(v)) cur.delete(v);
      else cur.add(v);
      if (cur.size) p.set(k, [...cur].join(","));
      else p.delete(k);
    });
  const activeCount = list("size").length + list("color").length + (sp.get("min") ? 1 : 0) + (sp.get("max") ? 1 : 0) + (sp.get("stock") ? 1 : 0);
  const clearAll = () =>
    update((p) => {
      for (const k of ["size", "color", "min", "max", "stock", "q"]) p.delete(k);
      setQ("");
    });

  const filters = (
    <div className="space-y-8">
      {facets.sizes.length ? (
        <fieldset>
          <legend className="eyebrow mb-3">{t.shop.size}</legend>
          <div className="flex flex-wrap gap-2">
            {facets.sizes.map((s) => (
              <button key={s} type="button" className="chip num" aria-pressed={list("size").includes(s)} onClick={() => toggle("size", s)}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      {facets.colors.length ? (
        <fieldset>
          <legend className="eyebrow mb-3">{t.shop.color}</legend>
          <div className="flex flex-wrap gap-2">
            {facets.colors.map((c) => (
              <button key={c.key} type="button" className="chip gap-2" aria-pressed={list("color").includes(c.key)} onClick={() => toggle("color", c.key)}>
                <span className="size-4 rounded-full ring-1 ring-current/30" style={{ background: c.hex }} />
                {locale === "ar" ? c.nameAr : c.nameEn}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <fieldset>
        <legend className="eyebrow mb-3">{t.shop.price}</legend>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            update((p) => {
              for (const k of ["min", "max"]) {
                const v = String(f.get(k) ?? "").replace(/\D/g, "");
                if (v) p.set(k, v);
                else p.delete(k);
              }
            });
          }}
        >
          <input name="min" inputMode="numeric" defaultValue={sp.get("min") ?? ""} placeholder={`${t.shop.min}${facets.priceMin ? ` ${facets.priceMin}` : ""}`} className="field num" aria-label={t.shop.min} />
          <span className="text-mute">–</span>
          <input name="max" inputMode="numeric" defaultValue={sp.get("max") ?? ""} placeholder={`${t.shop.max}${facets.priceMax ? ` ${facets.priceMax}` : ""}`} className="field num" aria-label={t.shop.max} />
          <button className="btn btn-ghost !min-h-12 !px-4 shrink-0">OK</button>
        </form>
      </fieldset>
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" className="size-5 accent-ink" checked={sp.get("stock") === "1"} onChange={(e) => update((p) => (e.target.checked ? p.set("stock", "1") : p.delete("stock")))} />
        <span className="font-semibold">{t.shop.inStock}</span>
      </label>
    </div>
  );

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-line py-3">
        <label className="relative flex-1 min-w-56">
          <IconSearch className="size-5 absolute top-1/2 -translate-y-1/2 start-3 text-mute pointer-events-none" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.shop.searchPlaceholder}
            className="field ps-10 bg-transparent border-transparent focus:border-ink"
            aria-label={t.nav.search}
          />
        </label>
        <button type="button" className="btn btn-ghost !min-h-11" onClick={() => setOpen(true)} aria-expanded={open}>
          <IconFilter /> {t.shop.filters}
          {activeCount ? <span className="num bg-ink text-paper rounded-full size-5 text-[11px] grid place-items-center">{activeCount}</span> : null}
        </button>
        <label className="sr-only" htmlFor="sort">{t.shop.sort}</label>
        <select
          id="sort"
          className="field !w-auto !min-h-11 bg-transparent"
          value={sp.get("sort") ?? "newest"}
          onChange={(e) => update((p) => (e.target.value === "newest" ? p.delete("sort") : p.set("sort", e.target.value)))}
        >
          <option value="newest">{t.shop.newest}</option>
          <option value="price_asc">{t.shop.priceAsc}</option>
          <option value="price_desc">{t.shop.priceDesc}</option>
        </select>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <p className={`text-mute transition-opacity ${pending ? "opacity-40" : ""}`} aria-live="polite">
          {t.shop.results(total)}
        </p>
        {activeCount || sp.get("q") ? (
          <button type="button" onClick={clearAll} className="underline underline-offset-4 font-semibold">
            {t.shop.clear}
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t.shop.filters}>
          <div className="backdrop absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="drawer absolute inset-y-0 end-0 w-full max-w-sm bg-paper flex flex-col">
            <div className="flex h-16 items-center justify-between px-5 border-b border-line">
              <h2 className="display text-2xl">{t.shop.filters}</h2>
              <button className="p-2 -me-2" onClick={() => setOpen(false)} aria-label={t.nav.close}>
                <IconClose />
              </button>
            </div>
            <div className={`flex-1 overflow-y-auto p-5 transition-opacity ${pending ? "opacity-60" : ""}`}>{filters}</div>
            <div className="border-t border-line p-5 grid grid-cols-2 gap-3">
              <button type="button" className="btn btn-ghost" onClick={clearAll}>
                {t.shop.clear}
              </button>
              <button type="button" className="btn btn-solid" onClick={() => setOpen(false)}>
                {t.shop.apply} <span className="num">({total})</span>
              </button>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
