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
  var key = new URLSearchParams(location.search).get("c");
  if (!key || !NAMES.hasOwnProperty(key)) return;
  var name = NAMES[key];

  var cards = document.querySelectorAll("main article[data-cat]");
  var shown = 0;
  cards.forEach(function (a) {
    var on = key === "new" || a.getAttribute("data-cat") === key;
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

  var count = document.querySelector("main p[aria-live]");
  if (count) {
    count.textContent = ar
      ? shown.toLocaleString("ar-EG") + (shown === 1 ? " قطعة" : " قطع")
      : shown + (shown === 1 ? " piece" : " pieces");
  }
  if (!shown && cards.length) {
    var grid = cards[0].parentNode, p = document.createElement("p");
    p.className = "mt-6 text-mute";
    p.textContent = ar ? "مفيش قطع في القسم ده لسه، هتنزل قريب." : "Nothing in this category yet. It's coming soon.";
    grid.parentNode.insertBefore(p, grid);
  }

  // keep the category when switching language
  document.querySelectorAll("header a[hreflang]").forEach(function (l) {
    var h = l.getAttribute("href");
    if (h && h !== "#" && h.indexOf("?") < 0) l.setAttribute("href", h + "?c=" + key);
  });
})();
