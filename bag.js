/* VOLK paper bag. Plain JS, no libraries, no network calls, nothing stored.
   showBag(item)          called by cart.js when a piece is added: a light dim layer, the bag rises,
                          the piece's picture drops into it, the bag pulses, and after 900ms it all goes
                          and the cart count goes up with a pulse. Fast repeated adds play it once.
   showBag({ order: o })  called by checkout.js when the order went through: the same bag stays on the
                          confirmation with a tick, the order number, the number of pieces, the total and
                          the delivery time, and a button back to the shop.
   Load after cart.js. */
(function () {
  var d = document.documentElement;
  var ar = (d.getAttribute("lang") || "ar").indexOf("ar") === 0;
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var T = ar ? {
    no: "رقم الطلب", count: "عدد القطع", total: "الإجمالي", ship: "مدة التوصيل", back: "ارجع للمتجر", shop: "shop.html",
    days: function (a, b) { return a + "–" + b + " أيام عمل"; },
    items: function (n, f) { return n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتين" : f(n) + (n <= 10 ? " قطع" : " قطعة"); }
  } : {
    no: "Order number", count: "Pieces", total: "Total", ship: "Delivery", back: "Back to the shop", shop: "en-shop.html",
    days: function (a, b) { return a + "–" + b + " working days"; },
    items: function (n) { return n + (n === 1 ? " item" : " items"); }
  };
  var LOGO = "assets/vk-mark-dark.webp";
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function fmt(n) { return new Intl.NumberFormat(ar ? "ar-EG" : "en-US").format(n); }
  function bagHTML(img, check) {
    return '<div class="vkb-stage"><div class="vkb-bag">' +
      '<span class="vkb-handle vkb-h1"></span><span class="vkb-handle vkb-h2"></span>' +
      '<div class="vkb-back"></div>' +
      (img ? '<img class="vkb-item" alt="" src="' + esc(img) + '">' : "") +
      '<div class="vkb-front"><img class="vkb-logo" alt="VOLK" src="' + LOGO + '" onerror="this.outerHTML=\'<span class=&quot;vkb-word&quot;>VOLK</span>\'"></div>' +
      (check ? '<span class="vkb-check">' + CHECK + "</span>" : "") +
      '</div><div class="vkb-ground"></div></div>';
  }

  /* ---------- the cart count waits for the bag ---------- */
  var badge = null, held = false, heldText = "", heldHidden = true;
  function findBadge() { return badge || (badge = document.querySelector("header .vkc-badge")); }
  document.addEventListener("volk:cart", function () {
    if (!held || !findBadge()) return;
    badge.textContent = heldText; badge.hidden = heldHidden;
  });
  function release() {
    held = false;
    d.classList.remove("vkb-hold");
    var b = findBadge(), C = window.VolkCart;
    if (!b || !C) return;
    var n = C.count();
    b.textContent = n > 99 ? "99+" : C.fmt(n);
    b.hidden = !n;
    b.classList.remove("is-bump", "vkb-bump"); void b.offsetWidth; b.classList.add("vkb-bump");
    setTimeout(function () { b.classList.remove("vkb-bump"); }, 500);
  }

  /* ---------- the cart drawer opens once the bag has gone ---------- */
  var busy = false, openLater = false;
  function wrapOpen() {
    var C = window.VolkCart;
    if (!C || C.open.vkb) return;
    var real = C.open;
    C.open = function () { if (busy) { openLater = true; return; } real.apply(this, arguments); };
    C.open.vkb = true;
  }

  var layer = null, timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function playAdd(item) {
    wrapOpen();
    if (busy) return;               /* one play at a time, no stacking */
    busy = true;
    var b = findBadge();
    if (b) { held = true; heldText = b.textContent; heldHidden = b.hidden; d.classList.add("vkb-hold"); }
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "vkb";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
    }
    layer.innerHTML = bagHTML(item && item.image, false);
    layer.className = "vkb";
    layer.hidden = false;
    void layer.offsetWidth;
    layer.classList.add("is-on");                       /* 0ms: dim layer, bag rises (500ms) */
    if (!still.matches) {
      later(function () { layer.classList.add("is-drop"); }, 350);   /* piece drops in (400ms) */
      later(function () { layer.classList.add("is-pulse"); }, 750);  /* small pulse */
    }
    later(function () {                                  /* 900ms: everything goes, count goes up */
      layer.classList.add("is-out");
      release();
    }, 900);
    later(function () {
      layer.hidden = true; layer.innerHTML = ""; layer.className = "vkb";
      timers = []; busy = false;
      if (openLater) { openLater = false; window.VolkCart.open(); }
    }, still.matches ? 900 : 1120);
  }

  function showDone(o) {
    var main = document.querySelector("#main h1[tabindex]");
    var wrap = main && main.parentNode;
    if (!wrap || wrap.querySelector(".vkb-done")) return;
    var C = window.VolkCart, D = window.DELIVERY_DAYS || { from: 3, to: 5 };
    var n = (o.items || []).reduce(function (s, i) { return s + (+i.qty || 0); }, 0);
    var box = document.createElement("div");
    box.className = "vkb-done";
    box.innerHTML = bagHTML("", true) +
      '<dl class="vkb-facts">' +
        '<div class="vkb-wide"><dt>' + T.no + '</dt><dd class="vkb-no num" dir="ltr">' + esc(o.no) + "</dd></div>" +
        "<div><dt>" + T.count + '</dt><dd class="num">' + T.items(n, fmt) + "</dd></div>" +
        "<div><dt>" + T.total + '</dt><dd class="num">' + (C ? C.money(o.total) : esc(o.total)) + "</dd></div>" +
        '<div class="vkb-wide"><dt>' + T.ship + "</dt><dd>" + T.days(ar ? fmt(D.from) : D.from, ar ? fmt(D.to) : D.to) + "</dd></div>" +
      "</dl>" +
      '<a class="btn btn-solid" href="' + T.shop + '">' + T.back + "</a>";
    main.parentNode.insertBefore(box, main.nextSibling);
    /* the order number and the keep-shopping button now sit with the bag, so the old copies go */
    var no = wrap.querySelector(".oc-no");
    if (no) { var lab = no.previousElementSibling; if (lab && lab.tagName === "P") lab.remove(); no.remove(); }
    var act = wrap.querySelector(".oc-actions"); if (act) act.remove();
  }

  wrapOpen();
  window.showBag = function (x) {
    try {
      if (x && x.order) showDone(x.order);
      else playAdd(x);
    } catch (e) {}
  };
})();
