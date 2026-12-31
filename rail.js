/* VOLK "the rail" (home page).
   Draws the pieces listed in VOLK_RAIL (products.js) hanging on a wooden rail inside [data-volk-rail].
   - Drag the rail sideways with the mouse (phones scroll it with a finger, with scroll-snap).
   - Hover a piece: it lifts, the others dim, and its name and price show big at the bottom left.
   - Tap a piece: its card opens over the page (price, sizes, add to cart, product link).
     Esc or a click outside closes it. If a piece has a "back" photo, "see the back" turns it around.
   Load after products.js and cart.js. */
(function () {
  var box = document.querySelector("[data-volk-rail]");
  var LIST = window.VOLK_RAIL || [], PRODUCTS = window.VOLK_PRODUCTS || [], C = window.VolkCart;
  if (!box || !LIST.length || !C) return;

  var d = document.documentElement, ar = (d.getAttribute("lang") || "ar").indexOf("ar") === 0;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var T = ar ? {
    drag: "اسحب", view: "دوس", size: "المقاس", color: "اللون", add: "أضف للسلة", details: "صفحة المنتج",
    close: "إغلاق", turn: "شوف الضهر", front: "شوف القدام", rear: "من ورا", pick: "اختار مقاسك الأول",
    pickColor: "اختار اللون", out: "خلص", added: "اتضافت للسلة", pre: "طلب مسبق:", rail: "قطع الشماعة",
    off: function (n) { return "وفّر " + n; }
  } : {
    drag: "Drag", view: "View", size: "Size", color: "Colour", add: "Add to cart", details: "Product page",
    close: "Close", turn: "See the back", front: "See the front", rear: "back", pick: "Choose your size first",
    pickColor: "Choose a colour", out: "sold out", added: "Added to your cart", pre: "Pre-order:", rail: "Pieces on the rail",
    off: function (n) { return "Save " + n; }
  };

  function product(id) { for (var k = 0; k < PRODUCTS.length; k++) if (PRODUCTS[k].id === id) return PRODUCTS[k]; return null; }
  function colorOf(p, key) { for (var k = 0; k < p.colors.length; k++) if (p.colors[k].key === key) return p.colors[k]; return null; }
  var esc = C.esc, money = C.money, pick = C.pick;
  function title(p, c) { return p.name + (c ? " (" + c.en + ")" : ""); }
  function url(p) { return (ar ? "product.html" : "en-product.html") + "?p=" + encodeURIComponent(p.id); }
  function two(n) { return new Intl.NumberFormat(ar ? "ar-EG" : "en-US", { minimumIntegerDigits: 2 }).format(n); }

  var items = LIST.map(function (r) {
    var p = product(r.product);
    return p ? { r: r, p: p, c: r.color ? colorOf(p, r.color) : null } : null;
  }).filter(Boolean);
  if (!items.length) return;
  function nameOf(it) {
    return (ar && it.p.ar ? it.p.ar : it.p.name) + (it.c ? " " + pick({ ar: it.c.ar, en: it.c.en }) : "");
  }

  /* ---------- the rail ---------- */
  var hanger = '<svg class="vr-hook" viewBox="0 0 100 46" aria-hidden="true">' +
    '<path class="vr-hook-h" d="M50 20c0-4 3-6 6-7.5 3.6-1.8 4.4-5.6 2.2-8.4-2.4-3-7.8-3-10.2.2" fill="none" stroke-width="3" stroke-linecap="round"/>' +
    '<path class="vr-hook-b" d="M50 19 5 41.5c-2.6 1.3-1.7 3.5 1 3.5h88c2.7 0 3.6-2.2 1-3.5Z" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  box.innerHTML =
    '<div class="vr-stage">' +
      '<div class="vr-floor" aria-hidden="true"></div>' +
      '<div class="vr-3d">' +
      '<div class="vr-bar" aria-hidden="true"></div>' +
      '<ul class="vr-track" aria-label="' + T.rail + '">' +
      items.map(function (it, i) {
        var tilt = ((i * 37 + 11) % 9 - 4) / 2;   /* a small fixed tilt per piece, between -2 and +2 degrees */
        return '<li class="vr-item" style="--s:' + (+it.r.size || 1) + ";--t:" + tilt + "deg;--i:" + i + '">' +
          '<button type="button" class="vr-piece" data-i="' + i + '" aria-label="' + esc(nameOf(it) + (ar ? "، " : ", ") + money(it.p.price)) + '" aria-haspopup="dialog">' +
            hanger + '<img src="' + esc(it.r.img) + '" alt="" loading="lazy" decoding="async" draggable="false">' +
          "</button></li>";
      }).join("") +
      "</ul>" +
      "</div>" +
      '<span class="vr-dot" aria-hidden="true">' + T.drag + "</span>" +
    "</div>";

  var stage = box.querySelector(".vr-stage"), track = box.querySelector(".vr-track"), dot = box.querySelector(".vr-dot");
  var sec = box.closest(".vr-sec") || box.parentNode;
  var nowBox = sec.querySelector(".vr-now"), nowN = sec.querySelector(".vr-now-n"), nowP = sec.querySelector(".vr-now-p");

  /* ---------- hovered piece: name and price at the bottom left ---------- */
  var hot = null;
  function showNow(i) {
    if (hot) { hot.classList.remove("is-hot"); hot = null; }
    if (i < 0) { sec.classList.remove("has-now"); return; }
    hot = track.querySelector('.vr-piece[data-i="' + i + '"]');
    if (hot) hot.classList.add("is-hot");
    if (!nowBox) { sec.classList.add("has-now"); return; }
    nowN.textContent = nameOf(items[i]);
    nowP.textContent = money(items[i].p.price);
    sec.classList.add("has-now");
  }
  track.addEventListener("pointerover", function (e) {
    if (e.pointerType !== "mouse") return;
    var b = e.target.closest(".vr-piece"); showNow(b ? +b.getAttribute("data-i") : -1);
  });
  track.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") showNow(-1); });
  track.addEventListener("focusin", function (e) { var b = e.target.closest(".vr-piece"); if (b) showNow(+b.getAttribute("data-i")); });
  track.addEventListener("focusout", function () { showNow(-1); });

  /* ---------- drag with the mouse ---------- */
  var down = false, moved = false, sx = 0, sl = 0;
  track.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
  });
  addEventListener("pointermove", function (e) {
    if (!down) return;
    var dx = e.clientX - sx;
    if (Math.abs(dx) > 5) { moved = true; track.classList.add("is-drag"); }
    if (moved) track.scrollLeft = sl - dx;
  });
  addEventListener("pointerup", function () {
    if (!down) return;
    down = false; track.classList.remove("is-drag");
    setTimeout(function () { moved = false; }, 0);
  });

  /* ---------- the round "drag" cursor (mouse only) ---------- */
  if (matchMedia("(pointer: fine)").matches) {
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      dot.style.transform = "translate(" + (e.clientX - r.left) + "px," + (e.clientY - r.top) + "px)";
      var over = e.target.closest && e.target.closest(".vr-piece");
      dot.textContent = over ? T.view : T.drag;
      dot.classList.toggle("is-view", !!over);
    });
    stage.addEventListener("pointerenter", function () { stage.classList.add("has-dot"); });
    stage.addEventListener("pointerleave", function () { stage.classList.remove("has-dot"); });
  }

  /* ---------- 3D: the rail and its pieces turn a few degrees with the mouse (mouse only, not with reduced motion) ---------- */
  var deep = box.querySelector(".vr-3d");
  if (deep && !still && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var MAX = 3, aim = 0, now = 0, tick = 0;
    var step = function () {
      now += (aim - now) * 0.12;                     /* ease toward the target angle, so it never shakes */
      if (Math.abs(aim - now) < 0.01) now = aim;
      deep.style.setProperty("--vr-ry", now.toFixed(3) + "deg");
      tick = now === aim ? 0 : requestAnimationFrame(step);
    };
    var go = function (a) { aim = a; if (!tick) tick = requestAnimationFrame(step); };
    stage.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var r = stage.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width * 2 - 1;  /* -1 at the left edge, +1 at the right */
      go(Math.max(-1, Math.min(1, x)) * MAX);
    });
    stage.addEventListener("pointerleave", function () { go(0); });
  }

  /* ---------- the card over the page ---------- */
  var layer = document.createElement("div");
  layer.className = "vr-layer";
  layer.hidden = true;
  layer.innerHTML = '<div class="vr-card" role="dialog" aria-modal="true" aria-labelledby="vr-card-h" tabindex="-1"></div>';
  document.body.appendChild(layer);
  var card = layer.firstChild, open = -1, lastFocus = null;

  track.addEventListener("click", function (e) {
    var b = e.target.closest(".vr-piece");
    if (!b || moved) return;
    show(+b.getAttribute("data-i"));
  });

  function show(i) {
    var it = items[i], p = it.p, c = it.c;
    if (open < 0) lastFocus = document.activeElement;
    open = i;
    var color = c || (p.colors.length === 1 ? p.colors[0] : null), size = "";
    var off = p.was && p.was > p.price ? p.was - p.price : 0;
    var back = it.r.back;
    var name = ar && p.ar ? p.ar : p.name;
    card.innerHTML =
      '<div class="vr-top"><button type="button" class="vr-x" aria-label="' + T.close + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg><span>' + T.close + "</span></button>" +
      '<span class="vr-count num">' + two(i + 1) + " / " + two(items.length) + "</span></div>" +
      '<div class="vr-body">' +
        '<div class="vr-fig"><div class="vr-flip">' +
          '<img class="vr-f" src="' + esc(it.r.img) + '" alt="' + esc(nameOf(it)) + '">' +
          (back ? '<img class="vr-b" src="' + esc(back) + '" alt="' + esc(name + " " + T.rear) + '">' : "") +
        "</div></div>" +
        '<div class="vr-info">' +
          '<p class="vr-en latin-display">' + esc(p.name) + "</p>" +
          '<h3 class="vr-name" id="vr-card-h">' + esc(name) + (c ? " <span>" + esc(pick({ ar: c.ar, en: c.en })) + "</span>" : "") + "</h3>" +
          '<p class="vr-price num"><b>' + money(p.price) + "</b>" +
            (off ? " <s>" + money(p.was) + "</s> <em>" + T.off(money(off)) + "</em>" : "") + "</p>" +
          (pick(p.fabric) ? '<p class="vr-fab">' + esc(pick(p.fabric)) + "</p>" : "") +
          (pick(p.preorder) ? '<p class="vr-pre">' + T.pre + " " + esc(pick(p.preorder)) + "</p>" : "") +
          (back ? '<button type="button" class="vr-turn" aria-pressed="false">' + T.turn + "</button>" : "") +
          (c || p.colors.length === 1 ? "" :
            '<fieldset class="vr-set vr-colors"><legend>' + T.color + '</legend><div role="radiogroup" aria-label="' + T.color + '">' +
            p.colors.map(function (k) {
              return '<button type="button" role="radio" aria-checked="false" data-c="' + esc(k.key) + '"><i style="background:' + esc(k.hex) + '"></i>' + esc(pick({ ar: k.ar, en: k.en })) + "</button>";
            }).join("") + "</div></fieldset>") +
          '<fieldset class="vr-set vr-sizes"><legend>' + T.size + '</legend><div role="radiogroup" aria-label="' + T.size + '">' +
            p.sizes.map(function (s) {
              return '<button type="button" role="radio" aria-checked="false" data-s="' + esc(s[0]) + '"' + (s[1] ? "" : ' disabled aria-label="' + esc(s[0] + " " + T.out) + '"') + ">" + esc(s[0]) + "</button>";
            }).join("") + "</div></fieldset>" +
          '<p class="vr-msg" role="status" aria-live="polite"></p>' +
          '<div class="vr-actions"><button type="button" class="vr-add">' + T.add + "</button>" +
          '<a class="vr-more" href="' + url(p) + '">' + T.details + "</a></div>" +
        "</div>" +
      "</div>";
    if (layer.hidden) {
      layer.hidden = false;
      d.classList.add("vr-lock");
      void layer.offsetWidth;
      layer.classList.add("is-on");
    }
    card.querySelector(".vr-x").focus({ preventScroll: true });

    var msg = card.querySelector(".vr-msg");
    function radios(sel, cb) {
      var g = card.querySelector(sel);
      if (!g) return;
      g.addEventListener("click", function (e) {
        var b = e.target.closest("[role='radio']");
        if (!b || b.disabled) return;
        g.querySelectorAll("[role='radio']").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
        cb(b);
      });
    }
    radios(".vr-colors [role='radiogroup']", function (b) { color = colorOf(p, b.getAttribute("data-c")); msg.textContent = ""; });
    radios(".vr-sizes [role='radiogroup']", function (b) { size = b.getAttribute("data-s"); msg.textContent = ""; });

    card.querySelector(".vr-add").addEventListener("click", function () {
      if (!color) { msg.textContent = T.pickColor; nudge(".vr-colors"); return; }
      if (!size) { msg.textContent = T.pick; nudge(".vr-sizes"); return; }
      C.add({
        id: p.id, name: { ar: title(p, color), en: title(p, color) }, price: p.price, image: (color.photos || [])[0] || it.r.img,
        url: { ar: "product.html?p=" + p.id, en: "en-product.html?p=" + p.id }, size: size,
        colorKey: color.key, color: { ar: color.ar, en: color.en }, preorder: p.preorder || ""
      }, 1);
      msg.textContent = T.added;
      C.open();
    });
    card.querySelector(".vr-x").addEventListener("click", shut);
    var turn = card.querySelector(".vr-turn");
    if (turn) turn.addEventListener("click", function () {
      var on = turn.getAttribute("aria-pressed") !== "true";
      turn.setAttribute("aria-pressed", on ? "true" : "false");
      turn.textContent = on ? T.front : T.turn;
      card.querySelector(".vr-fig").classList.toggle("is-back", on);
    });
  }

  function nudge(sel) {
    var s = card.querySelector(sel);
    if (!s) return;
    s.classList.remove("vr-need"); void s.offsetWidth; s.classList.add("vr-need");
    var f = s.querySelector("[role='radio']:not([disabled])");
    if (f) f.focus();
  }

  function shut() {
    if (open < 0) return;
    var was = open;
    open = -1;
    layer.classList.remove("is-on");
    d.classList.remove("vr-lock");
    setTimeout(function () { if (open < 0) { layer.hidden = true; card.innerHTML = ""; } }, still ? 0 : 250);
    var b = track.querySelector('.vr-piece[data-i="' + was + '"]');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); else if (b) b.focus({ preventScroll: true });
  }
  layer.addEventListener("click", function (e) { if (e.target === layer) shut(); });
  addEventListener("keydown", function (e) {
    if (open < 0) return;
    if (e.key === "Escape") {
      if (document.querySelector(".vkc.is-open")) return;   /* the cart drawer closes first */
      shut(); return;
    }
    if (e.key === "Tab") {    /* keep the keyboard inside the card */
      var f = card.querySelectorAll("button:not([disabled]), a[href]");
      if (!f.length || document.querySelector(".vkc.is-open")) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
