/* VOLK shared site script (static site, every page).
   Reads store-config.js and products.js, then:
   - keeps the numbers in the moving top bar and in every [data-volk] spot equal to the settings,
   - adds the floating WhatsApp button,
   - fills the footer contact lines (WhatsApp, email, Instagram, reply hours),
   - draws product cards ([data-volk-grid]), the mood cards ([data-volk-moods]) and the shipping table ([data-volk-shiptable]).
   Load it after store-config.js, products.js and cart.js, before the page's own scripts. */
(function () {
  var d = document.documentElement;
  var ar = (d.getAttribute("lang") || "ar").indexOf("ar") === 0, L = ar ? "ar" : "en";
  var W = window;
  var WA = String(W.STORE_WHATSAPP || "").replace(/\D/g, "");
  var FREE = +W.FREE_SHIPPING_MIN || 0, RET = +W.RETURN_DAYS || 0, DAYS = W.DELIVERY_DAYS || { from: 3, to: 5 };
  var GOV = W.SHIPPING_BY_GOVERNORATE || [], PRODUCTS = W.VOLK_PRODUCTS || [], MOODS = W.VOLK_MOODS || [];
  var ED = W.VOLK_EDITION || { ar: "الإصدار ٠١", en: "Edition 01" };

  function fmt(n) { return new Intl.NumberFormat(ar ? "ar-EG" : "en-US").format(n); }
  function money(n) { return ar ? fmt(n) + " ج.م" : "EGP " + fmt(n); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function pick(v) { return v && typeof v === "object" ? (v[L] || v.ar || v.en || "") : (v || ""); }
  function minFee() { return GOV.reduce(function (m, g) { return Math.min(m, g.fee); }, GOV.length ? Infinity : 0); }
  function days() { return ar ? fmt(DAYS.from) + "–" + fmt(DAYS.to) : DAYS.from + "–" + DAYS.to; }
  function waLink(text) { return WA ? "https://wa.me/" + WA + (text ? "?text=" + encodeURIComponent(text) : "") : ""; }
  function localPhone() { return WA.indexOf("20") === 0 ? "0" + WA.slice(2) : WA; }
  function productUrl(p) { return (ar ? "product.html" : "en-product.html") + "?p=" + encodeURIComponent(p.id); }
  function title(p, c) { c = c || p.colors[0]; return p.name + (c ? " (" + c.en + ")" : ""); }

  /* ---------- the language link keeps the same product / category ---------- */
  var qs = location.search.replace(/([?&])r=[^&]*&?/, "$1").replace(/[?&]$/, "");
  if (qs) document.querySelectorAll("header a[hreflang]").forEach(function (l) {
    var h = l.getAttribute("href");
    if (h && h.indexOf("?") < 0 && h.indexOf("#") < 0) l.setAttribute("href", h + qs);
  });

  /* ---------- numbers from the settings ---------- */
  var VALUES = {
    free: function () { return money(FREE); },
    "return": function () { return fmt(RET); },
    days: days,
    minfee: function () { return money(minFee()); },
    hours: function () { return fmt(+W.CONFIRM_HOURS || 48); },
    phone: localPhone,
    edition: function () { return pick(ED); }
  };
  document.querySelectorAll("[data-volk]").forEach(function (el) {
    var f = VALUES[el.getAttribute("data-volk")];
    if (f) el.textContent = f();
  });

  /* ---------- top bar: the line moves; copies fill the width so the loop has no gap ---------- */
  document.querySelectorAll(".vb-track").forEach(function (t) {
    var unit = t.querySelector(".vb-unit");
    if (!unit) return;
    t.querySelectorAll(".vb-unit[aria-hidden]").forEach(function (c) { c.remove(); });
    var need = Math.max(2, Math.ceil((W.innerWidth * 2) / Math.max(1, unit.getBoundingClientRect().width)) + 1);
    for (var k = 1; k < need; k++) {
      var c = unit.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      t.appendChild(c);
    }
    t.style.setProperty("--vb-n", need);
  });

  /* ---------- WhatsApp: floating button + every [data-volk-wa] link ---------- */
  var waIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z"/></svg>';
  var hello = ar ? "أهلاً VOLK، عندي سؤال" : "Hi VOLK, I have a question";
  if (WA) {
    var fab = document.createElement("a");
    fab.className = "vk-wa";
    fab.href = waLink(hello);
    fab.target = "_blank";
    fab.rel = "noopener";
    fab.setAttribute("aria-label", ar ? "كلمنا واتساب" : "Chat with us on WhatsApp");
    fab.innerHTML = waIcon;
    document.body.appendChild(fab);
  }
  document.querySelectorAll("[data-volk-wa]").forEach(function (a) {
    if (!WA) { a.closest("[data-volk-row]") ? a.closest("[data-volk-row]").remove() : a.remove(); return; }
    a.href = waLink(a.getAttribute("data-volk-wa") || hello);
    a.target = "_blank"; a.rel = "noopener";
    var n = a.querySelector("[data-volk-wa-n]");
    if (n) n.textContent = localPhone();
  });

  /* ---------- email, Instagram, reply hours: hidden while empty in store-config.js ---------- */
  function fill(sel, val, href) {
    document.querySelectorAll(sel).forEach(function (el) {
      var row = el.closest("[data-volk-row]") || el;
      if (!val) { row.hidden = true; return; }
      row.hidden = false;
      if (el.tagName === "A" && href) el.href = href;
      var t = el.querySelector("[data-volk-t]") || el;
      t.textContent = val;
    });
  }
  var mail = String(W.STORE_EMAIL || "").trim(), ig = String(W.STORE_INSTAGRAM || "").replace(/^@/, "").trim();
  fill("[data-volk-email]", mail, "mailto:" + mail);
  fill("[data-volk-ig]", ig && "@" + ig, "https://instagram.com/" + encodeURIComponent(ig));
  fill("[data-volk-hours]", pick(W.STORE_REPLY_HOURS));

  /* ---------- product cards ---------- */
  function card(p, i) {
    var c = p.colors[0], ph = c.photos || [];
    var badge = p.preorder ? (ar ? "طلب مسبق" : "Pre-order") : p.was > p.price ? (ar ? "وفّر " : "Save ") + money(p.was - p.price) : "";
    return '<article class="card group relative vk-card" data-cat="' + esc(p.cat) + '" data-mood="' + esc(p.mood || "") + '" data-p="' + esc(p.id) + '">' +
      '<a class="block" href="' + productUrl(p) + '"><div class="card-media relative aspect-[3/4] overflow-hidden bg-bone">' +
      '<img src="' + esc(ph[0] || "") + '" alt="' + esc(title(p)) + '" width="900" height="1200" loading="lazy" decoding="async" class="primary absolute inset-0 size-full object-cover">' +
      (ph[1] ? '<img src="' + esc(ph[1]) + '" alt="" loading="lazy" decoding="async" class="secondary absolute inset-0 size-full object-cover opacity-0">' : "") +
      (badge ? '<span class="vk-badge num">' + esc(badge) + "</span>" : "") + "</div>" +
      '<div class="vk-card-b"><h3 class="vk-pname">' + esc(title(p)) + "</h3>" + (ar ? '<p class="vk-par">' + esc(p.ar) + "</p>" : "") +
      '<p class="vk-cprice num"><span>' + money(p.price) + "</span>" + (p.was > p.price ? " <s>" + money(p.was) + "</s>" : "") + "</p>" +
      (p.colors.length > 1 ? '<div class="vk-sw" aria-label="' + (ar ? "الألوان" : "Colours") + '">' + p.colors.map(function (x) {
        return '<span title="' + esc(ar ? x.ar : x.en) + '" style="background:' + esc(x.hex) + '"></span>';
      }).join("") + "</div>" : "") +
      "</div></a></article>";
  }
  document.querySelectorAll("[data-volk-grid]").forEach(function (g) {
    var spec = g.getAttribute("data-volk-grid") || "all", list = PRODUCTS.slice();
    var m = /^related:(.+)$/.exec(spec);
    if (m) list = list.filter(function (p) { return p.id !== m[1]; }).slice(0, 4);
    if (!list.length) return;
    g.innerHTML = list.map(card).join("");
  });

  /* ---------- "pick your mood" ---------- */
  document.querySelectorAll("[data-volk-moods]").forEach(function (box) {
    var shop = ar ? "shop.html" : "en-shop.html";
    box.innerHTML = MOODS.map(function (m, i) {
      var n = PRODUCTS.filter(function (p) { return p.mood === m.id; }).length, t = m[L] || m.ar;
      return '<a class="vk-mood" style="--i:' + i + '" href="' + shop + "?m=" + encodeURIComponent(m.id) + '">' +
        '<img src="' + esc(m.image) + '" alt="" loading="lazy" decoding="async">' +
        '<span class="vk-mood-b"><span class="vk-label num">' + (ar ? (n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتين" : fmt(n) + " قطع") : n + (n === 1 ? " piece" : " pieces")) + "</span>" +
        '<span class="vk-mood-t">' + esc(t.t) + '</span><span class="vk-mood-s">' + esc(t.s) + "</span></span></a>";
    }).join("");
  });

  /* ---------- shipping table ---------- */
  document.querySelectorAll("[data-volk-shiptable]").forEach(function (tb) {
    tb.innerHTML = GOV.map(function (g) {
      return "<tr><th scope=\"row\">" + esc(g[L] || g.ar) + '</th><td class="num">' + money(g.fee) + '</td><td class="num">' + days() + (ar ? " أيام عمل" : " working days") + "</td></tr>";
    }).join("");
  });

  W.VolkSite = { money: money, fmt: fmt, esc: esc, pick: pick, minFee: minFee, days: days, waLink: waLink, waIcon: waIcon, localPhone: localPhone,
    productUrl: productUrl, title: title, card: card, lang: L, free: FREE, ret: RET, edition: pick(ED) };
})();
