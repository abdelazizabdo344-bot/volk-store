/* VOLK cart for the static site.
   Saved in localStorage under "volk_cart", so it stays when the page is closed and opened again.
   One line per product + size + colour; adding the same one again raises its quantity.
   The cart icon in the header shows the number of pieces and opens the cart drawer.
   Other scripts use window.VolkCart (add, read, clear, money, open). */
(function () {
  var KEY = "volk_cart", MAX = 10;
  var d = document.documentElement;
  var ar = (d.getAttribute("lang") || "ar").indexOf("ar") === 0;
  var L = ar ? "ar" : "en";
  var T = ar ? {
    cart: "السلة", close: "إغلاق", empty: "سلتك فاضية", emptyHint: "لسه ما ضفتش أي قطعة.", shop: "روح للمتجر",
    size: "المقاس", color: "اللون", qty: "الكمية", remove: "احذف", subtotal: "المجموع",
    shipNote: "الشحن بيتحسب في الخطوة الجاية حسب محافظتك.", checkout: "كمّل الطلب", more: "كمل تسوق",
    products: "المنتجات", ship: "الشحن", total: "الإجمالي", gov: "المحافظة", govPick: "اختار محافظتك", from: "من", free: "مجاني",
    plusShip: "+ الشحن", each: "للقطعة", pre: "طلب مسبق:",
    left: function (m) { return "باقي لك " + m + " والشحن يبقى مجاني"; }, gotFree: "الشحن عندك مجاني",
    less: "قلل الكمية", plus: "زود الكمية", items: function (n) { return n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتين" : fmt(n) + (n <= 10 ? " قطع" : " قطعة"); },
    shopUrl: "shop.html", checkoutUrl: "checkout.html"
  } : {
    cart: "Cart", close: "Close", empty: "Your cart is empty", emptyHint: "You haven't added anything yet.", shop: "Go to the shop",
    size: "Size", color: "Colour", qty: "Quantity", remove: "Remove", subtotal: "Subtotal",
    shipNote: "Shipping is worked out at the next step, by governorate.", checkout: "Continue to checkout", more: "Keep shopping",
    products: "Products", ship: "Shipping", total: "Total", gov: "Governorate", govPick: "Choose your governorate", from: "from", free: "Free",
    plusShip: "+ shipping", each: "each", pre: "Pre-order:",
    left: function (m) { return m + " more and shipping is free"; }, gotFree: "Your shipping is free",
    less: "Decrease quantity", plus: "Increase quantity", items: function (n) { return n + (n === 1 ? " item" : " items"); },
    shopUrl: "en-shop.html", checkoutUrl: "en-checkout.html"
  };

  function fmt(n) { return new Intl.NumberFormat(ar ? "ar-EG" : "en-US").format(n); }
  function money(n) { return ar ? fmt(n) + " ج.م" : "EGP " + fmt(n); }
  function pick(v) { return v && typeof v === "object" ? (v[L] || v.ar || v.en || "") : (v || ""); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }

  function valid(i) {
    return i && typeof i.id === "string" && typeof i.price === "number" && isFinite(i.price) && i.price >= 0 &&
      typeof i.size === "string" && typeof i.qty === "number" && i.qty >= 1;
  }
  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(c) ? c.filter(valid).map(function (i) { i.qty = Math.min(MAX, Math.floor(i.qty)); return i; }) : [];
    } catch (e) { return []; }
  }
  function write(c) {
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    refresh();
  }
  function same(a, b) { return a.id === b.id && a.size === b.size && (a.colorKey || "") === (b.colorKey || ""); }

  function bump() {
    if (!badge) return;
    badge.classList.remove("is-bump"); void badge.offsetWidth; badge.classList.add("is-bump");
  }
  function add(item, qty) {
    var c = read(), n = Math.max(1, Math.floor(qty || 1));
    if (window.showBag) window.showBag(item);
    setTimeout(bump, 0);
    for (var k = 0; k < c.length; k++) {
      if (same(c[k], item)) { c[k].qty = Math.min(MAX, c[k].qty + n); write(c); return; }
    }
    var line = {};
    for (var p in item) line[p] = item[p];
    line.qty = Math.min(MAX, n);
    c.push(line);
    write(c);
  }
  function setQty(idx, q) {
    var c = read();
    if (!c[idx]) return;
    c[idx].qty = Math.max(1, Math.min(MAX, q));
    write(c);
  }
  function removeAt(idx) { var c = read(); c.splice(idx, 1); write(c); }
  function clear() { write([]); }
  function count(c) { return (c || read()).reduce(function (s, i) { return s + i.qty; }, 0); }

  /* ---------- prices: products.js decides the price of each piece, quantity offer included ---------- */
  function product(id) {
    var list = window.VOLK_PRODUCTS || [];
    for (var k = 0; k < list.length; k++) if (list[k].id === id) return list[k];
    return null;
  }
  function basePrice(i) { var p = product(i.id); return p ? p.price : i.price; }
  /* price of one piece when the cart holds n pieces of the same product (any size or colour) */
  function tierPrice(p, n) {
    var u = p.price;
    (p.tiers || []).forEach(function (t) { if (n >= t[0] && t[1] < u) u = t[1]; });
    return u;
  }
  function unitPrice(i, c) {
    var p = product(i.id);
    if (!p) return i.price;
    var n = (c || read()).reduce(function (s, x) { return s + (x.id === i.id ? x.qty : 0); }, 0);
    return tierPrice(p, n);
  }
  function linePrice(i, c) { return unitPrice(i, c) * i.qty; }
  function subtotal(c) { c = c || read(); return c.reduce(function (s, i) { return s + linePrice(i, c); }, 0); }

  /* ---------- shipping: table in store-config.js, free above FREE_SHIPPING_MIN ---------- */
  var GOV = window.SHIPPING_BY_GOVERNORATE || [], FREE = +window.FREE_SHIPPING_MIN || 0, GKEY = "volk_gov";
  function gov(id) { for (var k = 0; k < GOV.length; k++) if (GOV[k].id === id) return GOV[k]; return null; }
  function minFee() { return GOV.reduce(function (m, g) { return Math.min(m, g.fee); }, GOV.length ? Infinity : 0); }
  function shipFee(id, sub) { var g = gov(id); if (!g) return null; return FREE && sub >= FREE ? 0 : g.fee; }
  function savedGov() { try { return localStorage.getItem(GKEY) || ""; } catch (e) { return ""; } }
  function saveGov(id) { try { if (id) localStorage.setItem(GKEY, id); else localStorage.removeItem(GKEY); } catch (e) {} }

  /* ---------- header icon ---------- */
  var btn = document.querySelector('header button[aria-label^="السلة"], header button[aria-label^="Cart"]');
  var badge;
  if (btn) {
    btn.type = "button";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-controls", "vk-cart");
    badge = document.createElement("span");
    badge.className = "vkc-badge num";
    badge.setAttribute("aria-hidden", "true");
    btn.appendChild(badge);
    btn.addEventListener("click", function () { open(); });
  }

  /* ---------- drawer ---------- */
  var icon = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M5 12h14"></path></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M5 12h14M12 5v14"></path></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"></path><path d="M9 8V6a3 3 0 0 1 6 0v2"></path></svg>'
  };
  var root = document.createElement("div");
  root.className = "vkc";
  root.id = "vk-cart";
  root.hidden = true;
  root.innerHTML =
    '<div class="vkc-shade" data-vkc-close></div>' +
    '<div class="vkc-panel" role="dialog" aria-modal="true" aria-labelledby="vkc-title">' +
    '<div class="vkc-top"><h2 id="vkc-title" class="vkc-title"><span class="display">' + T.cart + '</span> <span class="vkc-count num"></span></h2>' +
    '<button type="button" class="vkc-x" aria-label="' + T.close + '" data-vkc-close>' + icon.x + '</button></div>' +
    '<div class="vkc-body"></div><div class="vkc-foot"></div></div>';
  document.body.appendChild(root);
  var body = root.querySelector(".vkc-body"), foot = root.querySelector(".vkc-foot"), countEl = root.querySelector(".vkc-count");
  var isOpen = false, closeTimer, lastFocus;

  function renderDrawer(c) {
    var n = count(c);
    countEl.textContent = n ? "(" + fmt(n) + ")" : "";
    if (!c.length) {
      body.innerHTML = '<div class="vkc-empty">' + icon.bag + '<p class="vkc-empty-t">' + T.empty + '</p><p class="vkc-empty-h">' + T.emptyHint +
        '</p><a class="vkc-btn vkc-solid" href="' + T.shopUrl + '">' + T.shop + '</a></div>';
      foot.innerHTML = "";
      foot.hidden = true;
      return;
    }
    var h = '<ul class="vkc-list">';
    c.forEach(function (i, k) {
      var name = esc(pick(i.name)), url = pick(i.url);
      h += '<li class="vkc-line">' +
        '<a class="vkc-img" href="' + esc(url || "#") + '" tabindex="-1" aria-hidden="true"><img src="' + esc(i.image || "") + '" alt="" loading="lazy"></a>' +
        '<div class="vkc-info"><p class="vkc-name">' + (url ? '<a href="' + esc(url) + '">' + name + "</a>" : name) + '</p>' +
        '<p class="vkc-meta">' + T.size + ': <span class="num">' + esc(i.size) + '</span>' + (pick(i.color) ? ' · ' + T.color + ': ' + esc(pick(i.color)) : "") + '</p>' +
        (pick(i.preorder) ? '<p class="vkc-pre">' + T.pre + " " + esc(pick(i.preorder)) + "</p>" : "") +
        '<div class="vkc-row"><div class="vkc-qty" role="group" aria-label="' + T.qty + '">' +
        '<button type="button" data-vkc-dec="' + k + '" aria-label="' + T.less + '"' + (i.qty <= 1 ? " disabled" : "") + '>' + icon.minus + '</button>' +
        '<span class="num" aria-live="polite">' + fmt(i.qty) + '</span>' +
        '<button type="button" data-vkc-inc="' + k + '" aria-label="' + T.plus + '"' + (i.qty >= MAX ? " disabled" : "") + '>' + icon.plus + '</button></div>' +
        '<p class="vkc-price num">' + money(linePrice(i, c)) + (unitPrice(i, c) < basePrice(i) ? '<span class="vkc-each">' + money(unitPrice(i, c)) + " " + T.each + "</span>" : "") + '</p></div>' +
        '<button type="button" class="vkc-rm" data-vkc-rm="' + k + '">' + T.remove + '</button></div></li>';
    });
    body.innerHTML = h + "</ul>";
    foot.hidden = false;
    var sub = subtotal(c), g = savedGov(), fee = shipFee(g, sub), free = FREE && sub >= FREE;
    var bar = "";
    if (FREE) {
      var pct = Math.min(100, Math.round(sub / FREE * 100));
      bar = '<div class="vkc-free' + (free ? " is-done" : "") + '"><p>' + (free ? T.gotFree : T.left('<b class="num">' + money(FREE - sub) + "</b>")) + "</p>" +
        '<div class="vkc-track" role="progressbar" aria-valuemin="0" aria-valuemax="' + FREE + '" aria-valuenow="' + Math.min(sub, FREE) + '" aria-label="' + T.ship + '"><span class="vkc-fill" style="width:' + pct + '%"></span></div></div>';
    }
    var opts = '<option value="">' + T.govPick + "</option>" + GOV.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === g ? " selected" : "") + ">" + esc(x[L] || x.ar) + "</option>";
    }).join("");
    var shipTxt = fee === null ? (free ? T.free : T.from + " " + money(minFee())) : fee === 0 ? T.free : money(fee);
    var totalTxt = fee === null && !free ? money(sub) + " " + T.plusShip : money(sub + (fee || 0));
    foot.innerHTML = bar +
      '<dl class="vkc-dl"><div><dt>' + T.products + ' <span class="vkc-n">(' + T.items(n) + ')</span></dt><dd class="num">' + money(sub) + "</dd></div>" +
      '<div class="vkc-ship"><dt><label for="vkc-gov">' + T.ship + '</label><select id="vkc-gov" class="vkc-gov" aria-label="' + T.gov + '">' + opts + "</select></dt>" +
      '<dd class="num' + (fee === null && !free ? " vkc-pending" : "") + '">' + shipTxt + "</dd></div>" +
      '<div class="vkc-total"><dt>' + T.total + '</dt><dd class="num">' + totalTxt + "</dd></div></dl>" +
      '<a class="vkc-btn vkc-solid" href="' + T.checkoutUrl + '">' + T.checkout + "</a>";
  }

  function refresh() {
    var c = read(), n = count(c);
    if (btn) {
      btn.setAttribute("aria-label", T.cart + " (" + n + ")");
      badge.textContent = n > 99 ? "99+" : fmt(n);
      badge.hidden = !n;
    }
    renderDrawer(c);
    document.dispatchEvent(new CustomEvent("volk:cart", { detail: { cart: c } }));
  }

  function open() {
    if (isOpen) return;
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    root.hidden = false;
    void root.offsetWidth;
    root.classList.add("is-open");
    d.classList.add("vkc-lock");
    isOpen = true;
    var x = root.querySelector(".vkc-x");
    setTimeout(function () { x.focus({ preventScroll: true }); }, 30);
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove("is-open");
    d.classList.remove("vkc-lock");
    closeTimer = setTimeout(function () { root.hidden = true; }, 420);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  root.addEventListener("click", function (e) {
    var t = e.target.closest("button, a, [data-vkc-close]");
    if (!t) return;
    if (t.hasAttribute("data-vkc-close")) { close(); return; }
    var c = read(), k;
    if (t.hasAttribute("data-vkc-inc")) { k = +t.getAttribute("data-vkc-inc"); if (c[k]) setQty(k, c[k].qty + 1); keepFocus("data-vkc-inc", k); }
    else if (t.hasAttribute("data-vkc-dec")) { k = +t.getAttribute("data-vkc-dec"); if (c[k]) setQty(k, c[k].qty - 1); keepFocus("data-vkc-dec", k); }
    else if (t.hasAttribute("data-vkc-rm")) { removeAt(+t.getAttribute("data-vkc-rm")); var f = root.querySelector(".vkc-rm, .vkc-empty a"); (f || root.querySelector(".vkc-x")).focus(); }
  });
  function keepFocus(attr, k) {
    var b = root.querySelector("[" + attr + '="' + k + '"]');
    if (b && !b.disabled) b.focus(); else { b = root.querySelector('[data-vkc-inc="' + k + '"], [data-vkc-dec="' + k + '"]'); if (b) b.focus(); }
  }
  document.addEventListener("keydown", function (e) {
    if (!isOpen) return;
    if (e.key === "Escape") { close(); return; }
    if (e.key === "Tab") {
      var f = root.querySelectorAll('.vkc-panel a[href], .vkc-panel button:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  root.addEventListener("change", function (e) {
    if (e.target && e.target.id === "vkc-gov") { saveGov(e.target.value); refresh(); var s2 = root.querySelector("#vkc-gov"); if (s2) s2.focus(); }
  });
  addEventListener("storage", function (e) { if (e.key === KEY || e.key === GKEY) refresh(); });
  addEventListener("pageshow", function (e) { if (e.persisted) refresh(); });

  window.VolkCart = { read: read, add: add, clear: clear, count: count, subtotal: subtotal, money: money, fmt: fmt, pick: pick, esc: esc, lang: L, open: open, close: close,
    product: product, tierPrice: tierPrice, unitPrice: unitPrice, linePrice: linePrice, basePrice: basePrice,
    gov: gov, govs: GOV, minFee: minFee, shipFee: shipFee, savedGov: savedGov, saveGov: saveGov, freeMin: FREE };
  refresh();
})();
