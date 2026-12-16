/**
 * Day / night switch (the bulb in the header).
 * Day is the site as designed; night sets data-theme="dark" on <html> and the CSS at the end of globals.css turns the light parts dark.
 * The choice is kept in localStorage; THEME_BOOT runs before the page paints so a returning visitor never sees a flash.
 * The static site has the same logic in theme.js at the repo root.
 */
export const THEME_KEY = "volk-theme";

export const THEME_BOOT = `try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}`;

export function isNight(): boolean {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

function apply(night: boolean) {
  const d = document.documentElement;
  if (night) d.setAttribute("data-theme", "dark");
  else d.removeAttribute("data-theme");
  try {
    localStorage.setItem(THEME_KEY, night ? "dark" : "light");
  } catch {}
}

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };

/** Flips the theme, with the new look spreading out from the bulb. Returns the new state (true = night). */
export function flipTheme(btn: HTMLElement, onApply?: (night: boolean) => void): boolean {
  const night = !isNight();
  const d = document.documentElement;
  const run = () => {
    apply(night);
    onApply?.(night);
  };

  btn.classList.remove("is-swing", "is-flick");
  void btn.offsetWidth;
  btn.classList.add("is-swing");
  if (!night) btn.classList.add("is-flick");
  window.setTimeout(() => btn.classList.remove("is-swing", "is-flick"), 750);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    run();
    return night;
  }
  const doc = document as ViewTransitionDoc;
  if (doc.startViewTransition) {
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc
      .startViewTransition(run)
      .ready.then(() => {
        d.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
          { duration: 650, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
  } else {
    d.classList.add("theme-fade");
    run();
    window.setTimeout(() => d.classList.remove("theme-fade"), 450);
  }
  return night;
}
