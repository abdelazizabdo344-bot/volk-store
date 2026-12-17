/* Shop page categories for the static site.
   Every category link points to shop.html?c=<key> (en-shop.html in English). This script reads that key on the shop page
   and shows only the pieces of that category: title, breadcrumb, chip, piece count and the language link follow it.
   Each product card carries data-cat. "new" (New in) shows every piece. Load it before menu.js, which copies the header's
   language link into the mobile menu. */
(function () {
  var ar = (document.documentElement.getAttribute("lang") || "ar").indexOf("ar") === 0;
  var NAMES = ar
    ? { new: "الجديد", tees: "تيشيرتات", hoodies: "هوديز وسويتشيرتات", shirts: "قمصان" }
    : { new: "New in", tees: "T-Shirts", hoodies: "Hoodies & Sweatshirts", shirts: "Shirts" };
  var q = new URLSearchParams(location.search), key = q.get("c"), mood = q.get("m"), attr = "data-cat";
  /* ?m=<mood> comes from the "pick your mood" cards on the home page (VOLK_MOODS in products.js) */
  if (mood) {
    (window.VOLK_MOODS || []).forEach(function (m) { if (m.id === mood) NAMES[mood] = (m[ar ? "ar" : "en"] || m.ar).t; });
    if (NAMES.hasOwnProperty(mood) && !/^(new|tees|hoodies|shirts)$/.test(mood)) { key = mood; attr = "data-mood"; }
  }
  var cards = document.querySelectorAll("main article[data-cat]");
  function countText(n) { return ar ? (n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتين" : n.toLocaleString("ar-EG") + " قطع") : n + (n === 1 ? " piece" : " pieces"); }
  var countEl = document.querySelector("main p[aria-live]");
  if (countEl && cards.length) countEl.textContent = countText(cards.length);
  if (!key || !NAMES.hasOwnProperty(key)) return;
  var name = NAMES[key];

  var shown = 0;
  cards.forEach(function (a) {
    var on = key === "new" || a.getAttribute(attr) === key;
    a.style.display = on ? "" : "none";
    if (on) shown++;
  });

  var h1 = document.querySelector("main h1");
  if (h1) h1.textContent = name;
  document.title = name + " | VOLK";
  var crumb = document.querySelector('main nav[aria-label="breadcrumb"] span:last-child');
  if (crumb) crumb.textContent = name;

  document.querySelectorAll("main a.chip").forEach(function (c) {
    var m = /[?&]c=([a-z]+)/.exec(c.getAttribute("href") || "");
    var on = m ? m[1] === key : key === "new";
    c.setAttribute("aria-pressed", on ? "true" : "false");
  });

  if (countEl) countEl.textContent = countText(shown);
  if (!shown && cards.length) {
    var grid = cards[0].parentNode, p = document.createElement("p");
    p.className = "mt-6 text-mute";
    p.textContent = ar ? "مفيش قطع في القسم ده لسه، هتنزل قريب." : "Nothing in this category yet. It's coming soon.";
    grid.parentNode.insertBefore(p, grid);
  }

  // keep the category when switching language
  document.querySelectorAll("header a[hreflang]").forEach(function (l) {
    var h = l.getAttribute("href");
    if (h && h !== "#" && h.indexOf("?") < 0) l.setAttribute("href", h + (attr === "data-mood" ? "?m=" : "?c=") + key);
  });
})();
