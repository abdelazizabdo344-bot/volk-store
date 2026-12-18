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
  /* search titles and descriptions per category (keywords from the SEO sheet) */
  var SEO = ar ? {
    hoodies: { t: "هوديز رجالي تقيلة | لوكال براند مصري VOLK", d: "هوديز رجالي تقيلة وساده، هودي رجالي اسود ورمادي، من VOLK، لوكال براند هودي مصري. اختار مقاسك من دليل المقاسات، توصيل لكل مصر، والدفع عند الاستلام.",
      intro: 'هوديز VOLK تقيلة وساده، بألوان أساسية وقصّات بسيطة. مش متأكد من مقاسك؟ شوف <a class="link-draw" href="size-guide.html">دليل مقاسات الهودي</a>.' },
    tees: { t: "تيشيرتات رجالي | لوكال براند مصري VOLK", d: "تيشيرتات رجالي من VOLK، براند ملابس مصري بستايل بسيط. توصيل لكل مصر والدفع عند الاستلام." }
  } : {
    hoodies: { t: "Men's heavy hoodies in Egypt online | VOLK local brand", d: "Heavy, plain men's hoodies from VOLK, an Egyptian local brand. Pick your size with the size guide, delivery across Egypt, cash on delivery.",
      intro: 'VOLK hoodies are heavy and plain, in core colours and simple cuts. Not sure of your size? See the <a class="link-draw" href="en-size-guide.html">hoodie size guide</a>.' },
    tees: { t: "Men's tees | VOLK, Egyptian local brand", d: "Men's tees from VOLK, an Egyptian local brand with a simple style. Delivery across Egypt, cash on delivery." }
  };
  var seo = attr === "data-cat" && SEO[key];
  document.title = seo ? seo.t : name + " | VOLK";
  if (seo) {
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", seo.d);
    var cn = document.querySelector('link[rel="canonical"]');
    if (cn) cn.setAttribute("href", cn.getAttribute("href").split("?")[0] + "?c=" + key);
  }
  var crumb = document.querySelector('main nav[aria-label="breadcrumb"] span:last-child');
  if (crumb) crumb.textContent = name;

  document.querySelectorAll("main a.chip").forEach(function (c) {
    var m = /[?&]c=([a-z]+)/.exec(c.getAttribute("href") || "");
    var on = m ? m[1] === key : key === "new";
    c.setAttribute("aria-pressed", on ? "true" : "false");
  });

  if (seo && seo.intro && h1) {
    var ip = document.createElement("p");
    ip.className = "mt-4 max-w-2xl text-mute leading-relaxed";
    ip.innerHTML = seo.intro;
    h1.parentNode.insertBefore(ip, h1.nextSibling);
  }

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
