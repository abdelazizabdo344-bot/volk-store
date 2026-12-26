/* VOLK "the rail" (home page).
   Draws the pieces listed in VOLK_RAIL (products.js) hanging on a rail inside [data-volk-rail].
   - Drag the rail sideways with the mouse (phones scroll it with a finger as usual).
   - Tap a piece and it comes down: a panel shows it big, with its price, colours, sizes and an Add button.
   - If a piece has a "back" photo, a button turns it around.
   Load after products.js and cart.js. */
(function () {
  var box = document.querySelector("[data-volk-rail]");
  var LIST = window.VOLK_RAIL || [], PRODUCTS = window.VOLK_PRODUCTS || [], C = window.VolkCart;
  if (!box || !LIST.length || !C) return;

  var d = document.documentElement, ar = (d.getAttribute("lang") || "ar").indexOf("ar") === 0, L = ar ? "ar" : "en";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var T = ar ? {
    drag: "اسحب", view: "دوس", size: "المقاس", color: "اللون", add: "ضيف للسلة", details: "تفاصيل القطعة",
    back: "رجّعها للشماعة", turn: "لفّها", front: "من قدام", rear: "من ورا", pick: "اختار مقاسك الأول",
    pickColor: "اختار اللون", out: "خلص", was: "بدل", added: "اتضافت للسلة", pre: "طلب مسبق:", rail: "قطع الشماعة",
    off: function (n) { return "وفّر " + n; }
  } : {
    drag: "Drag", view: "View", size: "Size", color: "Colour", add: "Add to cart", details: "See the piece",
    back: "Back on the rail", turn: "Turn it", front: "Front", rear: "Back", pick: "Choose your size first",
    pickColor: "Choose a colour", out: "sold out", was: "was", added: "Added to your cart", pre: "Pre-order:", rail: "Pieces on the rail",
    off: function (n) { return "Save " + n; }
  };

  function product(id) { for (var k = 0; k < PRODUCTS.length; k++) if (PRODUCTS[k].id === id) return PRODUCTS[k]; return null; }
  function colorOf(p, key) { for (var k = 0; k < p.colors.length; k++) if (p.colors[k].key === key) return p.colors[k]; return null; }
  var esc = C.esc, money = C.money, pick = C.pick;
  function title(p, c) { return p.name + (c ? " (" + c.en + ")" : ""); }
  function url(p) { return (ar ? "product.html" : "en-product.html") + "?p=" + encodeURIComponent(p.id); }

  var items = LIST.map(function (r) {
    var p = product(r.product);
    return p ? { r: r, p: p, c: r.color ? colorOf(p, r.color) : null } : null;
  }).filter(Boolean);
  if (!items.length) return;

  /* ---------- the rail ---------- */
  var hook = '<svg class="vr-hook" viewBox="0 0 120 70" aria-hidden="true"><path d="M60 30c0-6 4-9 8-11 5-3 6-8 3-12-3-4-10-4-13 0" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M60 30 8 62h104L60 30Z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/></svg>';
  box.innerHTML =
    '<div class="vr-stage">' +
      '<div class="vr-bar" aria-hidden="true"></div>' +
      '<ul class="vr-track" aria-label="' + T.rail + '">' +
      items.map(function (it, i) {
        var name = pick(it.p.ar ? { ar: it.p.ar, en: it.p.name } : it.p.name) + (it.c ? " " + pick({ ar: it.c.ar, en: it.c.en }) : "");
        return '<li class="vr-item" style="--s:' + (+it.r.size || 1) + ';--i:' + i + '">' +
          '<button type="button" class="vr-piece" data-i="' + i + '" aria-label="' + esc(name + (ar ? "، " : ", ") + money(it.p.price)) + '" aria-expanded="false" aria-controls="vr-panel">' +
            hook + '<img src="' + esc(it.r.img) + '" alt="" loading="lazy" decoding="async" draggable="false">' +
          '</button>' +
          '<span class="vr-tag" aria-hidden="true">' + esc(name) + '<b>' + money(it.p.price) + '</b></span>' +
        '</li>';
      }).join("") +
      '</ul>' +
      '<span class="vr-dot" aria-hidden="true">' + T.drag + '</span>' +
    '</div>' +
    '<div class="vr-panel" id="vr-panel" hidden></div>';

  var stage = box.querySelector(".vr-stage"), track = box.querySelector(".vr-track"), dot = box.querySelector(".vr-dot");
  var panel = box.querySelector(".vr-panel");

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

  /* ---------- take a piece down ---------- */
  var open = -1;
  track.addEventListener("click", function (e) {
    var b = e.target.closest(".vr-piece");
    if (!b || moved) return;
    var i = +b.getAttribute("data-i");
    if (i === open) { shut(true); return; }
    show(i);
  });

  function setPieces() {
    track.querySelectorAll(".vr-piece").forEach(function (b) {
      var on = +b.getAttribute("data-i") === open;
      b.setAttribute("aria-expanded", on ? "true" : "false");
      b.parentNode.classList.toggle("is-down", on);
    });
  }

  function show(i) {
    var it = items[i], p = it.p, c = it.c;
    open = i; setPieces();
    var color = c || (p.colors.length === 1 ? p.colors[0] : null), size = "";
    var off = p.was && p.was > p.price ? p.was - p.price : 0;
    var back = it.r.back;
    var name = ar && p.ar ? p.ar : p.name;
    panel.innerHTML =
      '<div class="vr-card">' +
        '<div class="vr-fig' + (back ? " can-turn" : "") + '"><div class="vr-flip">' +
          '<img class="vr-f" src="' + esc(it.r.img) + '" alt="' + esc(name + (c ? " " + pick({ ar: c.ar, en: c.en }) : "")) + '">' +
          (back ? '<img class="vr-b" src="' + esc(back) + '" alt="' + esc(name + " " + T.rear) + '">' : "") +
        '</div>' +
        (back ? '<button type="button" class="vr-turn" aria-pressed="false">' + T.turn + '</button>' : "") +
        '</div>' +
        '<div class="vr-info">' +
          '<p class="vr-en latin-display">' + esc(p.name) + '</p>' +
          '<h3 class="vr-name">' + esc(name) + (c ? ' <span>' + esc(pick({ ar: c.ar, en: c.en })) + '</span>' : "") + '</h3>' +
          '<p class="vr-price num"><b>' + money(p.price) + '</b>' +
            (off ? ' <s>' + money(p.was) + '</s> <em>' + T.off(money(off)) + '</em>' : "") + '</p>' +
          (pick(p.fabric) ? '<p class="vr-fab">' + esc(pick(p.fabric)) + '</p>' : "") +
          (pick(p.preorder) ? '<p class="vr-pre">' + T.pre + " " + esc(pick(p.preorder)) + '</p>' : "") +
          (c || p.colors.length === 1 ? "" :
            '<fieldset class="vr-set vr-colors"><legend>' + T.color + '</legend><div role="radiogroup" aria-label="' + T.color + '">' +
            p.colors.map(function (k) {
              return '<button type="button" role="radio" aria-checked="false" data-c="' + esc(k.key) + '"><i style="background:' + esc(k.hex) + '"></i>' + esc(pick({ ar: k.ar, en: k.en })) + '</button>';
            }).join("") + '</div></fieldset>') +
          '<fieldset class="vr-set vr-sizes"><legend>' + T.size + '</legend><div role="radiogroup" aria-label="' + T.size + '">' +
            p.sizes.map(function (s) {
              return '<button type="button" role="radio" aria-checked="false" data-s="' + esc(s[0]) + '"' + (s[1] ? "" : ' disabled aria-label="' + esc(s[0] + " " + T.out) + '"') + '>' + esc(s[0]) + '</button>';
            }).join("") + '</div></fieldset>' +
          '<p class="vr-msg" role="status" aria-live="polite"></p>' +
          '<div class="vr-actions"><button type="button" class="vr-add">' + T.add + '</button>' +
          '<a class="vr-more" href="' + url(p) + '">' + T.details + '</a></div>' +
          '<button type="button" class="vr-close">' + T.back + '</button>' +
        '</div>' +
      '</div>';
    panel.hidden = false;
    panel.classList.remove("is-in"); void panel.offsetWidth; panel.classList.add("is-in");

    var msg = panel.querySelector(".vr-msg");
    function radios(sel, cb) {
      var g = panel.querySelector(sel);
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

    panel.querySelector(".vr-add").addEventListener("click", function () {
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
    panel.querySelector(".vr-close").addEventListener("click", function () { shut(true); });
    var turn = panel.querySelector(".vr-turn");
    if (turn) turn.addEventListener("click", function () {
      var on = turn.getAttribute("aria-pressed") !== "true";
      turn.setAttribute("aria-pressed", on ? "true" : "false");
      turn.textContent = on ? T.front : T.turn;
      panel.querySelector(".vr-fig").classList.toggle("is-back", on);
    });

    var r = panel.getBoundingClientRect();
    if (r.top > innerHeight - 120 || r.top < 0) panel.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" });
  }

  function nudge(sel) {
    var s = panel.querySelector(sel);
    if (!s) return;
    s.classList.remove("vr-need"); void s.offsetWidth; s.classList.add("vr-need");
    var f = s.querySelector("[role='radio']:not([disabled])");
    if (f) f.focus();
  }

  function shut(focus) {
    var was = open;
    open = -1; setPieces();
    panel.hidden = true; panel.innerHTML = "";
    if (focus && was > -1) {
      var b = track.querySelector('.vr-piece[data-i="' + was + '"]');
      if (b) b.focus({ preventScroll: true });
    }
  }
  panel.addEventListener("keydown", function (e) { if (e.key === "Escape") shut(true); });
})();
