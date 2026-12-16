/* Mobile menu for the hamburger button in the header (static site; mirrors the drawer in src/components/store/Header.tsx).
   Builds the panel from the header itself, so the section links stay the same as the desktop menu.
   Closes with X, a tap outside, Esc, or a swipe toward its own edge. The page behind does not scroll while it is open. */
(function () {
  var d = document.documentElement, body = document.body;
  var btn = document.querySelector("header .vk-start > button.lg\\:hidden");
  if (!btn) return;
  var ar = (d.getAttribute("lang") || "ar").indexOf("ar") === 0;
  var T = ar
    ? { menu: "القائمة", close: "إغلاق", account: "حسابي", shipping: "الشحن والاسترجاع", other: "en.html" }
    : { menu: "Menu", close: "Close", account: "My account", shipping: "Shipping & returns", other: "index.html" };

  var desk = document.querySelectorAll('header nav[aria-label] a');
  var langA = document.querySelector("header .vk-end a[hreflang]");
  var langHref = langA && langA.getAttribute("href") !== "#" ? langA.getAttribute("href") : T.other;
  var langText = langA ? langA.textContent.trim() : ar ? "English" : "عربي";

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"></path></svg>';
  var x = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>';

  var root = el("div", { class: "vm", id: "vk-menu", hidden: "" });
  var shade = el("div", { class: "vm-shade", "aria-hidden": "true" });
  var panel = el("div", { class: "vm-panel", role: "dialog", "aria-modal": "true", "aria-label": T.menu });
  var top = el("div", { class: "vm-top" });
  top.appendChild(el("a", { class: "vm-logo", href: ar ? "index.html" : "en.html", "aria-label": "VOLK" },
    '<img class="vm-day" src="assets/vk-mark-dark.webp?v=2" alt="VOLK" width="160" height="143">' +
    '<img class="vm-night" src="assets/vk-mark.webp" alt="" aria-hidden="true" width="160" height="143">'));
  var closeBtn = el("button", { type: "button", class: "vm-x", "aria-label": T.close }, x);
  top.appendChild(closeBtn);

  var nav = el("nav", { class: "vm-nav", "aria-label": T.menu });
  var cats = el("ul", { class: "vm-cats" });
  desk.forEach(function (a) {
    var li = el("li");
    var link = el("a", { class: "display", href: a.getAttribute("href") });
    link.textContent = a.textContent.trim();
    link.insertAdjacentHTML("beforeend", arrow);
    li.appendChild(link);
    cats.appendChild(li);
  });
  var more = el("ul", { class: "vm-more" });
  [["account.html", T.account], ["shipping.html", T.shipping], [langHref, langText, ar ? "en" : "ar"]].forEach(function (r) {
    var li = el("li"), a = el("a", { href: r[0] });
    if (r[2]) { a.setAttribute("lang", r[2]); a.setAttribute("hreflang", r[2]); }
    a.textContent = r[1];
    li.appendChild(a);
    more.appendChild(li);
  });
  nav.appendChild(cats);
  nav.appendChild(more);
  panel.appendChild(top);
  panel.appendChild(nav);
  root.appendChild(shade);
  root.appendChild(panel);
  body.appendChild(root);

  btn.setAttribute("aria-controls", "vk-menu");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("type", "button");

  var open = false, y = 0, timer;
  var wide = matchMedia("(min-width: 64rem)");

  function lock() {
    y = window.scrollY || d.scrollTop;
    body.style.top = -y + "px";
    d.classList.add("vm-lock");
  }
  function unlock() {
    d.classList.remove("vm-lock");
    body.style.top = "";
    var sb = d.style.scrollBehavior;
    d.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
    d.style.scrollBehavior = sb;
  }
  function show() {
    if (open) return;
    open = true;
    clearTimeout(timer);
    root.hidden = false;
    lock();
    void panel.offsetWidth;
    root.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    closeBtn.focus({ preventScroll: true });
    document.addEventListener("keydown", onKey);
  }
  function hide(noFocus) {
    if (!open) return;
    open = false;
    root.classList.remove("is-open", "is-drag");
    panel.style.removeProperty("--vm-drag");
    shade.style.opacity = "";
    btn.setAttribute("aria-expanded", "false");
    document.removeEventListener("keydown", onKey);
    unlock();
    if (!noFocus) btn.focus({ preventScroll: true });
    timer = setTimeout(function () { if (!open) root.hidden = true; }, 460);
  }
  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); hide(); return; }
    if (e.key !== "Tab") return;
    var f = panel.querySelectorAll("a[href], button");
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  btn.addEventListener("click", function () { open ? hide() : show(); });
  closeBtn.addEventListener("click", function () { hide(); });
  shade.addEventListener("click", function () { hide(); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) hide(true); });
  var onWide = function (m) { if (m.matches) hide(true); };
  if (wide.addEventListener) wide.addEventListener("change", onWide); else wide.addListener(onWide);
  addEventListener("pageshow", function (e) { if (e.persisted) hide(true); });

  // Swipe toward the panel's own edge to close: right in Arabic, left in English.
  var sx, sy, st, dx = 0, mode = null, dir = d.getAttribute("dir") === "rtl" ? 1 : -1;
  panel.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); dx = 0; mode = null;
  }, { passive: true });
  panel.addEventListener("touchmove", function (e) {
    if (sx == null) return;
    var mx = e.touches[0].clientX - sx, my = e.touches[0].clientY - sy;
    if (!mode) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      mode = Math.abs(mx) > Math.abs(my) ? "x" : "y";
      if (mode === "x") root.classList.add("is-drag");
    }
    if (mode !== "x") return;
    if (e.cancelable) e.preventDefault();
    dx = Math.max(0, mx * dir);
    panel.style.setProperty("--vm-drag", dx * dir + "px");
    shade.style.opacity = String(Math.max(0, 1 - dx / panel.offsetWidth));
  }, { passive: false });
  function end() {
    if (sx == null) return;
    var fast = dx > 40 && Date.now() - st < 250;
    sx = null;
    if (mode !== "x") return;
    root.classList.remove("is-drag");
    if (dx > panel.offsetWidth * 0.3 || fast) {
      hide();
    } else {
      panel.style.removeProperty("--vm-drag");
      shade.style.opacity = "";
    }
    mode = null;
  }
  panel.addEventListener("touchend", end);
  panel.addEventListener("touchcancel", end);
})();
