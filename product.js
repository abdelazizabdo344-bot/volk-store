/* VOLK product page (static site): product.html?p=<id> and en-product.html?p=<id>.
   Draws the whole page from products.js, in this order:
   photos, name (+ hidden reviews line), price block, shipping line, colour, sizes + size guide,
   quantity offer, quantity + "Add to cart" + "Buy now", three trust lines, description, related pieces,
   and the bar that sticks to the bottom on phones.
   Needs store-config.js, products.js, cart.js and volk.js loaded before it. */
(function () {
  var root = document.getElementById("vp");
  if (!root || !window.VolkCart || !window.VolkSite) return;
  var C = window.VolkCart, S = window.VolkSite, ar = C.lang === "ar", L = C.lang;
  var esc = S.esc, money = S.money, fmt = S.fmt;
  var LIST = window.VOLK_PRODUCTS || [];
  var id = new URLSearchParams(location.search).get("p") || root.getAttribute("data-default");
  var P = C.product(id) || LIST[0];
  if (!P) return;

  var T = ar ? {
    home: "الرئيسية", cats: { tees: "تيشيرتات", hoodies: "هوديز وسويتشيرتات", shirts: "قمصان" }, shop: "shop.html", checkout: "checkout.html",
    save: "وفّر", ship: function (m, d) { return "الشحن يبدأ من " + m + " — التوصيل " + d + " أيام عمل — الدفع عند الاستلام"; },
    color: "اللون", size: "المقاس", guide: "دليل المقاس", pick: "اختار المقاس الأول", soldout: "خلص",
    ladder: "كل ما تاخد أكتر، القطعة بتقل", piece: function (n) { return n === 1 ? "قطعة" : n === 2 ? "قطعتين" : fmt(n) + " قطع"; }, each: "للقطعة",
    qty: "الكمية", less: "قلل الكمية", more: "زود الكمية", add: "أضف للسلة", buy: "اشتري الآن",
    pre: function (dt) { return "اطلب الآن — الشحن يبدأ " + dt; }, preBadge: "طلب مسبق",
    trust: ["الدفع عند الاستلام", "توصيل في " + S.days() + " أيام عمل", "استرجاع خلال " + fmt(S.ret) + " يوم"],
    desc: "الوصف", care: "تعليمات الغسيل", shipLink: "الشحن", returnsLink: "الاسترجاع والاستبدال", shipUrl: "shipping.html", returnsUrl: "returns.html",
    related: "ممكن يعجبك كمان", chooseSize: "اختار المقاس", photo: "صور المنتج",
    g: { title: "دليل المقاس", unit: "مقاسات القطعة نفسها وهي مفرودة، بالسنتيمتر.", sample: "أرقام تجريبية لحد ما المقاسات الحقيقية تنزل.",
      cols: ["المقاس", "الكتف", "الصدر", "الطول", "طول الكم", "عرض الكم", "فتحة الكم"], weight: "الوزن التقريبي", kg: "كجم",
      wcols: ["المقاس", "الوزن"], tip: "لو بين مقاسين خد الأكبر.", help: "محتاج مساعدة في المقاس؟", helpBtn: "كلمنا واتساب",
      chest: "الصدر", length: "الطول", close: "اقفل",
      msg: function (n, u) { return "أهلاً VOLK، محتاج مساعدة في مقاس " + n + "\n" + u; } }
  } : {
    home: "Home", cats: { tees: "T-Shirts", hoodies: "Hoodies & Sweatshirts", shirts: "Shirts" }, shop: "en-shop.html", checkout: "en-checkout.html",
    save: "Save", ship: function (m, d) { return "Shipping from " + m + " — Delivery in " + d + " working days — Cash on delivery"; },
    color: "Colour", size: "Size", guide: "Size guide", pick: "Choose a size first", soldout: "sold out",
    ladder: "The more you take, the less each piece costs", piece: function (n) { return n === 1 ? "1 piece" : n + " pieces"; }, each: "each",
    qty: "Quantity", less: "Decrease quantity", more: "Increase quantity", add: "Add to cart", buy: "Buy now",
    pre: function (dt) { return "Order now — ships from " + dt; }, preBadge: "Pre-order",
    trust: ["Cash on delivery", "Delivery in " + S.days() + " working days", S.ret + "-day returns"],
    desc: "Description", care: "Washing instructions", shipLink: "Shipping", returnsLink: "Returns & exchange", shipUrl: "en-shipping.html", returnsUrl: "en-returns.html",
    related: "You may also like", chooseSize: "Choose a size", photo: "Product photos",
    g: { title: "Size guide", unit: "Measurements of the garment laid flat, in cm.", sample: "Sample numbers until the real measurements are in.",
      cols: ["Size", "Shoulder", "Chest", "Length", "Sleeve length", "Sleeve width", "Armhole"], weight: "Rough weight guide", kg: "kg",
      wcols: ["Size", "Weight"], tip: "Between two sizes? Take the larger one.", help: "Need help with your size?", helpBtn: "Message us on WhatsApp",
      chest: "Chest", length: "Length", close: "Close",
      msg: function (n, u) { return "Hi VOLK, I need help choosing a size for " + n + "\n" + u; } }
  };
  var ic = {
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><path d="M2.5 6.5h11v10h-11zM13.5 10h4l3 3.2v3.3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><path d="M4 9h14l-3.5-3.5M20 15H6l3.5 3.5"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M5 12h14"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>',
    ruler: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" aria-hidden="true"><path d="m3.5 15.5 12-12 5 5-12 12z"/><path d="m7 12 2 2M9.5 9.5l1.5 1.5M12 7l2 2"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>'
  };

  var color = P.colors[0], size = null, qty = 1, MAX = 10;
  var pre = S.pick(P.preorder);
  var pageUrl = location.origin + location.pathname + "?p=" + encodeURIComponent(P.id);

  /* ---------- markup ---------- */
  function photos(c) {
    return (c.photos || []).map(function (src, i) {
      return '<div class="vp-shot"><img src="' + esc(src) + '" alt="' + (i ? "" : esc(ar ? P.ar + (c.ar ? " " + c.ar : "") + " من VOLK" : S.title(P, c) + " from VOLK")) + '" ' + (i ? 'loading="lazy"' : 'loading="eager" fetchpriority="high"') + ' decoding="async"></div>';
    }).join("");
  }
  var save = P.was > P.price ? P.was - P.price : 0;
  var h = '<div class="container-x pt-6"><nav class="vp-crumb" aria-label="breadcrumb"><a href="' + (ar ? "index.html" : "en.html") + '">' + T.home + '</a><span>/</span><a href="' + T.shop + "?c=" + esc(P.cat) + '">' + esc(T.cats[P.cat] || "") + "</a></nav></div>" +
    '<div class="container-x vp-grid">' +
    '<div class="vp-gallery"><div class="vp-slides" tabindex="0" aria-label="' + T.photo + '">' + photos(color) + '</div><div class="vp-dots" aria-hidden="true"></div></div>' +
    '<div class="vp-info">' +
    '<p class="vk-label">' + esc(T.cats[P.cat] || "") + "</p>" +
    '<h1 class="vp-name">' + esc(S.title(P, color)) + "</h1>" + (ar ? '<p class="vp-ar">' + esc(P.ar) + "</p>" : "") +
    '<div class="vp-rating" hidden></div>' +
    '<div class="vp-price"><span class="vp-now num">' + money(P.price) + "</span>" + (save ? '<s class="num">' + money(P.was) + '</s><span class="vp-save num">' + T.save + " " + money(save) + "</span>" : "") +
    (pre ? '<span class="vp-save vp-pre-b">' + T.preBadge + "</span>" : "") + "</div>" +
    '<p class="vp-ship num">' + T.ship(money(S.minFee()), S.days()) + "</p>" +
    (P.colors.length > 1 ? '<fieldset class="vp-f"><legend class="vk-label">' + T.color + ': <span class="vp-cname">' + esc(ar ? color.ar : color.en) + '</span></legend><div class="vp-colors" role="radiogroup">' +
      P.colors.map(function (c, i) {
        return '<button type="button" role="radio" aria-checked="' + (i ? "false" : "true") + '" data-c="' + esc(c.key) + '" aria-label="' + esc(ar ? c.ar : c.en) + '" title="' + esc(ar ? c.ar : c.en) + '"><span style="background:' + esc(c.hex) + '"></span></button>';
      }).join("") + "</div></fieldset>" : "") +
    '<fieldset class="vp-f vp-sizes-f"><div class="vp-lrow"><legend class="vk-label">' + T.size + '</legend><button type="button" class="vp-guide" data-sg-open aria-haspopup="dialog">' + ic.ruler + T.guide + "</button></div>" +
    '<div class="vp-sizes" role="radiogroup" aria-label="' + T.size + '">' + P.sizes.map(function (s) {
      return '<button type="button" role="radio" aria-checked="false" class="num"' + (s[1] ? "" : ' disabled aria-label="' + esc(s[0]) + " " + T.soldout + '"') + ">" + esc(s[0]) + "</button>";
    }).join("") + '</div><p class="vp-msg" aria-live="polite"></p></fieldset>';
  if (P.tiers && P.tiers.length > 1) {
    h += '<fieldset class="vp-f vp-ladder"><legend class="vk-label">' + T.ladder + '</legend><div role="radiogroup" aria-label="' + T.ladder + '">' +
      P.tiers.map(function (t, i) {
        var off = (P.price - t[1]) * t[0];
        return '<button type="button" role="radio" aria-checked="' + (i ? "false" : "true") + '" data-q="' + t[0] + '"><span class="vp-lq">' + T.piece(t[0]) + '</span><span class="vp-lp num">' + money(t[1]) + " " + T.each + "</span>" +
          (off > 0 ? '<span class="vp-ls num">' + T.save + " " + money(off) + "</span>" : "") + "</button>";
      }).join("") + "</div></fieldset>";
  }
  h += '<div class="vp-buy" id="buy-main"><div class="vp-qty" role="group" aria-label="' + T.qty + '"><button type="button" data-q="-1" aria-label="' + T.less + '">' + ic.minus + '</button><span class="num" aria-live="polite">1</span><button type="button" data-q="1" aria-label="' + T.more + '">' + ic.plus + "</button></div>" +
    '<button type="button" class="btn btn-solid vp-add">' + (pre ? esc(T.pre(pre)) : T.add) + "</button>" + (pre ? "" : '<button type="button" class="btn btn-ghost vp-now-btn">' + T.buy + "</button>") + "</div>" +
    '<ul class="vp-trust"><li>' + ic.cash + T.trust[0] + "</li><li>" + ic.truck + T.trust[1] + '</li><li>' + ic.back + T.trust[2] + "</li></ul>" +
    '<section class="vp-desc"><h2 class="vk-label">' + T.desc + '</h2><p class="vp-fabric">' + esc(S.pick(P.fabric)) + "</p><p>" + esc(S.pick(P.model)) + "</p>" +
    (P.about ? '<p class="vp-about">' + esc(S.pick(P.about)) + "</p>" : "") +
    '<h3 class="vk-label">' + T.care + "</h3><ul>" + ((P.care || window.VOLK_CARE || {})[L] || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
    '<p class="vp-links"><a href="' + T.shipUrl + '">' + T.shipLink + '</a><a href="' + T.returnsUrl + '">' + T.returnsLink + "</a></p></section>" +
    "</div></div>" +
    '<section class="container-x vp-related"><h2 class="display">' + T.related + '</h2><div class="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-4">' +
    LIST.filter(function (x) { return x.id !== P.id; }).slice(0, 4).map(S.card).join("") + "</div></section>";
  root.innerHTML = h;

  /* bar that sticks to the bottom on phones */
  var bar = document.createElement("div");
  bar.className = "vp-bar";
  bar.setAttribute("aria-hidden", "true");
  bar.innerHTML = '<img src="' + esc((color.photos || [])[0] || "") + '" alt=""><div class="vp-bar-t"><p class="vp-bar-n">' + esc(S.title(P, color)) + '</p><p class="vp-bar-m num"><span class="vp-bar-s">' + T.chooseSize +
    '</span> · <span class="vp-bar-p">' + money(P.price) + '</span></p></div><button type="button" class="btn btn-solid" tabindex="-1">' + (pre ? T.preBadge : T.add) + "</button>";
  document.body.appendChild(bar);

  /* size guide */
  var G = window.VOLK_SIZE_GUIDE || { rows: [], weight: [] };
  var dlg = document.createElement("dialog");
  dlg.className = "sg vp-sg";
  dlg.setAttribute("aria-labelledby", "sg-title");
  dlg.innerHTML = '<div class="sg-in"><div class="sg-top"><h2 id="sg-title" class="display">' + T.g.title + '</h2><button type="button" class="sg-x" aria-label="' + T.g.close + '" data-sg-close>' + ic.x + "</button></div>" +
    '<figure class="vp-fig"><svg viewBox="0 0 240 200" role="img" aria-label="' + T.g.chest + " / " + T.g.length + '"><path class="vp-fig-tee" d="M88 20 64 28 22 52l14 34 24-10v112h120V76l24 10 14-34-42-24-24-8c-4 12-16 20-32 20S92 32 88 20Z"/>' +
    '<path class="vp-fig-m" d="M64 92h112M64 87v10M176 87v10"/><path class="vp-fig-m" d="M200 22v166M195 22h10M195 188h10"/>' +
    '<text x="120" y="110" text-anchor="middle">' + T.g.chest + '</text><text x="216" y="105" text-anchor="middle" transform="rotate(90 216 105)">' + T.g.length + "</text></svg></figure>" +
    '<p class="sg-unit">' + T.g.unit + "</p>" + (G.sample ? '<p class="sg-sample">' + T.g.sample + "</p>" : "") +
    '<div class="sg-wrap"><table class="num"><thead><tr>' + T.g.cols.map(function (c) { return '<th scope="col">' + c + "</th>"; }).join("") + "</tr></thead><tbody>" +
    G.rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + "</th>" + r.slice(1).map(function (v) { return "<td>" + fmt(v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
    '<h3 class="vk-label vp-sg-h">' + T.g.weight + '</h3><div class="sg-wrap"><table class="num"><thead><tr><th scope="col">' + T.g.wcols[0] + '</th><th scope="col">' + T.g.wcols[1] + "</th></tr></thead><tbody>" +
    G.weight.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + "</th><td>" + fmt(r[1]) + "–" + fmt(r[2]) + " " + T.g.kg + "</td></tr>"; }).join("") + "</tbody></table></div>" +
    '<p class="vp-sg-tip">' + T.g.tip + "</p>" +
    '<div class="vp-sg-help"><p>' + T.g.help + '</p><a class="btn btn-ghost" target="_blank" rel="noopener" data-sg-wa>' + S.waIcon + T.g.helpBtn + "</a></div></div>";
  document.body.appendChild(dlg);
  var helpA = dlg.querySelector("[data-sg-wa]");
  function setHelp() { helpA.href = S.waLink(T.g.msg(S.title(P, color), pageUrl)); }
  setHelp();
  root.querySelector("[data-sg-open]").addEventListener("click", function () { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-sg-close]")) dlg.close(); });

  /* page title and description */
  function setTitle() {
    /* search words per category (SEO sheet); the visible name stays as it is */
    var KW = ar ? { hoodies: "هودي رجالي تقيل", tees: "تيشيرت رجالي", shirts: "قميص رجالي" } : { hoodies: "men's heavy hoodie", tees: "men's tee", shirts: "men's shirt" };
    var kw = KW[P.cat] || "", nameAr = P.ar + (color.ar ? " " + color.ar : "");
    document.title = ar ? nameAr + (kw ? " | " + kw : "") + " | VOLK" : S.title(P, color) + (kw ? " | " + kw + ", Egypt" : "") + " | VOLK";
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", (ar ? nameAr + " من VOLK، لوكال براند ملابس شبابي رجالي مصري. " : S.title(P, color) + " from VOLK, a local brand from Egypt. ") +
      (S.pick(P.fabric).indexOf("[") < 0 ? S.pick(P.fabric) + " · " : "") +
      (ar ? (P.cat === "hoodies" ? "سعر الهودي " : "السعر ") : "Price ") + money(P.price) + (ar ? ". توصيل لكل مصر والدفع عند الاستلام." : ". Delivery across Egypt, cash on delivery."));
  }
  setTitle();

  /* canonical + language links for this product (one product.html serves every product,
     so the address with ?p=<id> is set here) */
  (function () {
    var base = "https://abdelazizabdo344-bot.github.io/volk-store/", q = "?p=" + encodeURIComponent(P.id);
    var arU = base + "product.html" + q, enU = base + "en-product.html" + q, own = ar ? arU : enU;
    var head = document.head, c = head.querySelector('link[rel="canonical"]');
    if (!c) { c = document.createElement("link"); c.rel = "canonical"; head.appendChild(c); }
    c.href = own;
    var la = head.querySelector('link[rel="alternate"][hreflang="ar"]'), le = head.querySelector('link[rel="alternate"][hreflang="en"]');
    if (la) la.href = arU;
    if (le) le.href = enU;
    var og = head.querySelector('meta[property="og:url"]');
    if (og) og.setAttribute("content", own);
  })();

  /* ---------- gallery dots ---------- */
  var slides = root.querySelector(".vp-slides"), dots = root.querySelector(".vp-dots");
  function drawDots() {
    var n = slides.children.length;
    dots.innerHTML = n > 1 ? new Array(n + 1).join("<i></i>") : "";
    markDot();
  }
  function markDot() {
    var w = slides.clientWidth || 1, i = Math.round(Math.abs(slides.scrollLeft) / w);
    [].forEach.call(dots.children, function (x, k) { x.classList.toggle("on", k === i); });
  }
  slides.addEventListener("scroll", markDot, { passive: true });
  drawDots();

  /* ---------- radio groups ---------- */
  function radios(g, onPick) {
    if (!g) return function () {};
    var items = [].slice.call(g.querySelectorAll("[role='radio']"));
    function set(b, silent) {
      items.forEach(function (x) { var on = x === b; x.setAttribute("aria-checked", on ? "true" : "false"); x.tabIndex = on ? 0 : -1; });
      if (!silent) onPick(b);
    }
    var cur = items.filter(function (x) { return x.getAttribute("aria-checked") === "true"; })[0] || items.filter(function (x) { return !x.disabled; })[0];
    items.forEach(function (x) { x.tabIndex = x === cur ? 0 : -1; });
    items.forEach(function (b) {
      b.addEventListener("click", function () { if (!b.disabled) set(b); });
      b.addEventListener("keydown", function (e) {
        var k = e.key, rtl = document.documentElement.dir === "rtl";
        var step = k === "ArrowDown" || k === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : k === "ArrowUp" || k === (rtl ? "ArrowRight" : "ArrowLeft") ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        var live = items.filter(function (x) { return !x.disabled; }), i = live.indexOf(b);
        var nx = live[(i + step + live.length) % live.length];
        nx.focus(); set(nx);
      });
    });
    return set;
  }
  var nameEl = root.querySelector(".vp-name"), cName = root.querySelector(".vp-cname");
  radios(root.querySelector(".vp-colors"), function (b) {
    for (var k = 0; k < P.colors.length; k++) if (P.colors[k].key === b.getAttribute("data-c")) color = P.colors[k];
    nameEl.textContent = S.title(P, color);
    if (cName) cName.textContent = ar ? color.ar : color.en;
    slides.innerHTML = photos(color); slides.scrollLeft = 0; drawDots();
    bar.querySelector("img").src = (color.photos || [])[0] || "";
    bar.querySelector(".vp-bar-n").textContent = S.title(P, color);
    setTitle(); setHelp();
  });
  var sizeSet = root.querySelector(".vp-sizes-f"), msg = root.querySelector(".vp-msg");
  radios(root.querySelector(".vp-sizes"), function (b) {
    size = b.textContent.trim();
    sizeSet.classList.remove("vp-need");
    msg.textContent = "";
    bar.querySelector(".vp-bar-s").textContent = T.size + " " + size;
  });

  /* ---------- quantity + quantity offer ---------- */
  var qBox = root.querySelector(".vp-qty"), qOut = qBox.querySelector("span"), qDec = qBox.querySelector('[data-q="-1"]'), qInc = qBox.querySelector('[data-q="1"]');
  var ladder = root.querySelector(".vp-ladder [role='radiogroup']");
  var setTier = radios(ladder, function (b) { qty = +b.getAttribute("data-q"); showQty(true); });
  function showQty(fromLadder) {
    qOut.textContent = fmt(qty);
    qDec.disabled = qty <= 1; qInc.disabled = qty >= MAX;
    bar.querySelector(".vp-bar-p").textContent = money(C.tierPrice(P, qty) * qty);
    if (ladder && !fromLadder) {
      var best = null;
      [].forEach.call(ladder.children, function (b) { if (qty >= +b.getAttribute("data-q")) best = b; });
      if (best) setTier(best, true);
    }
  }
  qDec.addEventListener("click", function () { if (qty > 1) { qty--; showQty(); } });
  qInc.addEventListener("click", function () { if (qty < MAX) { qty++; showQty(); } });
  showQty();

  /* ---------- add / buy ---------- */
  function needSize() {
    if (size) return false;
    msg.textContent = T.pick;
    sizeSet.classList.remove("vp-need"); void sizeSet.offsetWidth; sizeSet.classList.add("vp-need");
    var r = sizeSet.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight) sizeSet.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    var f = sizeSet.querySelector("[role='radio']:not([disabled])");
    if (f) f.focus({ preventScroll: true });
    return true;
  }
  function addNow() {
    C.add({
      id: P.id, name: { ar: S.title(P, color), en: S.title(P, color) }, price: P.price, image: (color.photos || [])[0] || "",
      url: { ar: "product.html?p=" + P.id, en: "en-product.html?p=" + P.id }, size: size,
      colorKey: color.key, color: { ar: color.ar, en: color.en }, preorder: P.preorder || ""
    }, qty);
  }
  root.querySelector(".vp-add").addEventListener("click", function () { if (needSize()) return; addNow(); C.open(); });
  var nowBtn = root.querySelector(".vp-now-btn");
  if (nowBtn) nowBtn.addEventListener("click", function () { if (needSize()) return; addNow(); location.href = T.checkout; });
  bar.querySelector("button").addEventListener("click", function () { if (needSize()) return; addNow(); C.open(); });

  /* ---------- show the bottom bar once the buttons have scrolled away (phones only, by CSS) ---------- */
  var main = root.querySelector("#buy-main"), btn = bar.querySelector("button");
  function onScroll() {
    var on = main.getBoundingClientRect().bottom < 0;
    bar.classList.toggle("is-on", on);
    document.documentElement.classList.toggle("vp-bar-on", on);
    bar.setAttribute("aria-hidden", on ? "false" : "true");
    btn.tabIndex = on ? 0 : -1;
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();
})();
