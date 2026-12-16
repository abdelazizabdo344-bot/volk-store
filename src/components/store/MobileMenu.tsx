"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconClose } from "@/components/Icons";

type Item = { href: string; label: string };

/**
 * The phone menu behind the hamburger button. Slides in from the start side (right in Arabic, left in English),
 * with a dark layer over the page. Closes with X, a tap outside, Esc, a swipe toward its own edge, or a link.
 * The page behind does not scroll while it is open. Styles: the "mobile menu" block at the end of globals.css
 * (same as menu.css in the static site; menu.js there has the same behaviour).
 */
export function MobileMenu({
  open,
  onClose,
  locale,
  labels,
  cats,
  more,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  locale: string;
  labels: { menu: string; close: string };
  cats: Item[];
  more: Item[];
  lang: { href: string; label: string; code: string; onClick: () => void };
}) {
  const [mounted, setMounted] = useState(open);
  const panel = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  // keep it in the page while it slides out
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const id = setTimeout(() => setMounted(false), 460);
    return () => clearTimeout(id);
  }, [open]);

  // lock the page, focus, Esc, Tab stays inside, close when the window becomes desktop-wide
  useEffect(() => {
    if (!open) return;
    const d = document.documentElement;
    const body = document.body;
    const opener = document.activeElement as HTMLElement | null;
    const y = window.scrollY;
    body.style.top = `${-y}px`;
    d.classList.add("vm-lock");
    closeBtn.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const f = panel.current.querySelectorAll<HTMLElement>("a[href], button");
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const wide = matchMedia("(min-width: 64rem)");
    const onWide = (m: MediaQueryListEvent) => m.matches && onClose();
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);

    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      d.classList.remove("vm-lock");
      body.style.top = "";
      const sb = d.style.scrollBehavior;
      d.style.scrollBehavior = "auto";
      window.scrollTo(0, y);
      d.style.scrollBehavior = sb;
      opener?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  // swipe toward the panel's own edge to close
  useEffect(() => {
    const p = panel.current;
    if (!(open || mounted) || !p) return;
    const dir = document.documentElement.getAttribute("dir") === "rtl" ? 1 : -1;
    let sx: number | null = null;
    let sy = 0;
    let st = 0;
    let dx = 0;
    let mode: "x" | "y" | null = null;

    const reset = () => {
      p.style.removeProperty("--vm-drag");
      if (shade.current) shade.current.style.opacity = "";
    };
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      st = Date.now();
      dx = 0;
      mode = null;
    };
    const move = (e: TouchEvent) => {
      if (sx == null) return;
      const mx = e.touches[0].clientX - sx;
      const my = e.touches[0].clientY - sy;
      if (!mode) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        mode = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (mode === "x") root.current?.classList.add("is-drag");
      }
      if (mode !== "x") return;
      if (e.cancelable) e.preventDefault();
      dx = Math.max(0, mx * dir);
      p.style.setProperty("--vm-drag", `${dx * dir}px`);
      if (shade.current) shade.current.style.opacity = String(Math.max(0, 1 - dx / p.offsetWidth));
    };
    const end = () => {
      if (sx == null) return;
      const fast = dx > 40 && Date.now() - st < 250;
      sx = null;
      if (mode !== "x") return;
      mode = null;
      root.current?.classList.remove("is-drag");
      reset();
      if (dx > p.offsetWidth * 0.3 || fast) onClose();
    };
    p.addEventListener("touchstart", start, { passive: true });
    p.addEventListener("touchmove", move, { passive: false });
    p.addEventListener("touchend", end);
    p.addEventListener("touchcancel", end);
    return () => {
      p.removeEventListener("touchstart", start);
      p.removeEventListener("touchmove", move);
      p.removeEventListener("touchend", end);
      p.removeEventListener("touchcancel", end);
    };
  }, [open, mounted, onClose]);

  // let the closed position paint once before sliding in
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!open) {
      setShown(false);
      return;
    }
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(id);
  }, [open]);

  if (!open && !mounted) return null;

  return (
    <div ref={root} className={`vm${shown ? " is-open" : ""}`} id="vk-menu">
      <div ref={shade} className="vm-shade" aria-hidden="true" onClick={onClose} />
      <div ref={panel} className="vm-panel" role="dialog" aria-modal="true" aria-label={labels.menu}>
        <div className="vm-top">
          <Link href={`/${locale}`} className="vm-logo" aria-label="VOLK" onClick={onClose}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="vm-day" src="/brand/vk-mark-dark.webp" alt="VOLK" width={160} height={143} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="vm-night" src="/brand/vk-mark.webp" alt="" aria-hidden="true" width={160} height={143} />
          </Link>
          <button ref={closeBtn} type="button" className="vm-x" onClick={onClose} aria-label={labels.close}>
            <IconClose />
          </button>
        </div>
        <nav className="vm-nav" aria-label={labels.menu}>
          <ul className="vm-cats">
            {cats.map((c) => (
              <li key={c.href + c.label}>
                <Link href={c.href} className="display" onClick={onClose}>
                  {c.label}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="square" aria-hidden="true">
                    <path d="M4 12h15M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="vm-more">
            {more.map((m) => (
              <li key={m.href}>
                <Link href={m.href} onClick={onClose}>{m.label}</Link>
              </li>
            ))}
            <li>
              <Link
                href={lang.href}
                lang={lang.code}
                hrefLang={lang.code}
                onClick={() => {
                  lang.onClick();
                  onClose();
                }}
              >
                {lang.label}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}
