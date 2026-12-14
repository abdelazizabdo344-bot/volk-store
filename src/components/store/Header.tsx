"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { IconBag, IconClose, IconHeart, IconMenu, IconSearch, IconUser, IconArrow } from "@/components/Icons";
import { getDict } from "@/lib/dictionaries";
import { formatEGP, type Locale } from "@/lib/i18n";
import { useStore } from "./StoreProvider";
import { ThemeToggle } from "./ThemeToggle";

type Cat = { slug: string; nameAr: string; nameEn: string };
type Hit = { slug: string; name: string; price: number; image: string | null };

export function Header({ locale, categories, announcement }: { locale: Locale; categories: Cat[]; announcement?: string }) {
  const t = getDict(locale);
  const { count, openDrawer, bumpKey, ready } = useStore();
  const pathname = usePathname();
  const search = useSearchParams();
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setMenu(false);
    setSearching(false);
  }, [pathname, search]);

  const other: Locale = locale === "ar" ? "en" : "ar";
  const rest = pathname.replace(/^\/(ar|en)/, "");
  const qs = search.toString();
  const switchHref = `/${other}${rest}${qs ? `?${qs}` : ""}`;
  const name = (c: Cat) => (locale === "ar" ? c.nameAr : c.nameEn);

  return (
    <>
      {announcement ? (
        <div className="bg-ink text-paper text-center text-xs sm:text-sm py-2 px-4 on-dark">{announcement}</div>
      ) : null}
      <header className="sticky top-0 z-40 vk-header">
        <div className="container-x vk-bar">
          <div className="vk-start">
            <button className="lg:hidden -ms-2 p-2" onClick={() => setMenu(true)} aria-label={t.nav.menu}>
              <IconMenu />
            </button>
            <button className="p-2" onClick={() => setSearching(true)} aria-label={t.nav.search}>
              <IconSearch />
            </button>
            <nav className="hidden lg:flex items-center gap-7 ms-4 text-sm font-semibold" aria-label={t.nav.shop}>
              <Link href={`/${locale}/shop`} className="link-draw py-1">{t.nav.newIn}</Link>
              {categories.map((c) => (
                <Link key={c.slug} href={`/${locale}/shop?category=${c.slug}`} className="link-draw py-1">
                  {name(c)}
                </Link>
              ))}
            </nav>
          </div>
          <Link href={`/${locale}`} className="vk-home" aria-label="VOLK">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/vk-mark-dark.webp" alt="VOLK" width={160} height={143} className="vk-head vk-head-day" />
            {/* silver mark for the dark header at night */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/vk-mark.webp" alt="" aria-hidden="true" width={160} height={143} className="vk-head vk-head-night" />
          </Link>
          <div className="vk-end">
            <Link
              href={switchHref}
              onClick={() => (document.cookie = `volk_locale=${other};path=/;max-age=31536000;samesite=lax`)}
              className="px-2 py-2 text-sm font-semibold hidden sm:block"
              hrefLang={other}
              lang={other}
            >
              {t.nav.language}
            </Link>
            <ThemeToggle label={t.nav.nightMode} />
            <Link href={`/${locale}/account`} className="p-2" aria-label={t.nav.account}>
              <IconUser />
            </Link>
            <Link href={`/${locale}/wishlist`} className="p-2 hidden sm:block" aria-label={t.nav.wishlist}>
              <IconHeart />
            </Link>
            <button className="relative p-2 -me-2" onClick={openDrawer} aria-label={`${t.nav.cart} (${count})`}>
              <IconBag />
              {ready && count > 0 ? (
                <span key={bumpKey} className="bump absolute top-0.5 end-0 min-w-5 h-5 px-1 rounded-full bg-ink text-paper text-[11px] font-bold grid place-items-center num">
                  {count}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t.nav.menu}>
          <div className="backdrop absolute inset-0 bg-ink/50" onClick={() => setMenu(false)} />
          <div className="drawer-start absolute inset-y-0 start-0 w-[86%] max-w-sm bg-ink text-paper on-dark flex flex-col">
            <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
              <Logo className="h-5 w-auto" />
              <button className="p-2 -me-2" onClick={() => setMenu(false)} aria-label={t.nav.close}>
                <IconClose />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-5 py-6">
              <ul className="space-y-1">
                <li>
                  <Link href={`/${locale}/shop`} className="display text-4xl flex items-center justify-between py-3">
                    {t.nav.newIn} <IconArrow />
                  </Link>
                </li>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/${locale}/shop?category=${c.slug}`} className="display text-4xl flex items-center justify-between py-3">
                      {name(c)} <IconArrow />
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="mt-10 space-y-4 text-base text-paper/80">
                <li><Link href={`/${locale}/account`}>{t.nav.account}</Link></li>
                <li><Link href={`/${locale}/wishlist`}>{t.nav.wishlist}</Link></li>
                <li><Link href={`/${locale}/track`}>{t.nav.track}</Link></li>
                <li>
                  <Link href={switchHref} lang={other} onClick={() => (document.cookie = `volk_locale=${other};path=/;max-age=31536000;samesite=lax`)}>
                    {t.nav.language}
                  </Link>
                </li>
              </ul>
            </nav>
            <p className="px-5 pb-6 latin-display text-paper/30 text-xl">{t.brandLine}</p>
          </div>
        </div>
      ) : null}

      {searching ? <SearchOverlay locale={locale} onClose={() => setSearching(false)} /> : null}
    </>
  );
}

function SearchOverlay({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const t = getDict(locale);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits(null);
      return;
    }
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}&locale=${locale}`, { signal: ctrl.signal });
        if (r.ok) setHits((await r.json()).items);
      } catch {
        /* aborted */
      }
    }, 180);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [q, locale]);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t.nav.search}>
      <div className="backdrop absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className="page-fade relative bg-paper border-b border-line">
        <form
          className="container-x flex items-center gap-3 h-20"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) router.push(`/${locale}/shop?q=${encodeURIComponent(q.trim())}`);
          }}
        >
          <IconSearch className="size-6 shrink-0" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            enterKeyHint="search"
            placeholder={t.shop.searchPlaceholder}
            className="flex-1 bg-transparent text-xl sm:text-2xl outline-none placeholder:text-mute"
            aria-label={t.nav.search}
          />
          <button type="button" onClick={onClose} className="p-2" aria-label={t.nav.close}>
            <IconClose />
          </button>
        </form>
        {hits ? (
          <div className="container-x pb-6">
            {hits.length === 0 ? (
              <p className="text-mute py-4">{t.shop.noResults}</p>
            ) : (
              <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {hits.map((h) => (
                  <li key={h.slug}>
                    <Link href={`/${locale}/product/${h.slug}`} className="block group">
                      <div className="aspect-[3/4] bg-bone overflow-hidden">
                        {h.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={h.image} alt="" className="size-full object-cover group-hover:scale-[1.03] transition-transform duration-700" />
                        ) : null}
                      </div>
                      <p className="mt-2 text-sm font-semibold line-clamp-1">{h.name}</p>
                      <p className="text-sm text-mute num">{formatEGP(h.price, locale)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
