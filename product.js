/* VOLK product page (static site): colour, size and quantity choice, "Add to cart" and "Buy now".
   The product's own data sits on #buy-main as data-product (id, price, name, image, url).
   Needs cart.js loaded before it. */
(function () {
  var main = document.getElementById("buy-main");
  if (!main || !window.VolkCart) return;
  var P;
  try { P = JSON.parse(main.getAttribute("data-product")); } catch (e) { return; }
  var C = window.VolkCart, ar = C.lang === "ar";
  var T = ar
    ? { pick: "اختار المقاس الأول", added: "اتضافت للسلة", checkout: "checkout.html" }
    : { pick: "Choose a size first", added: "Added to your cart", checkout: "en-checkout.html" };

  var groups = document.querySelectorAll("main fieldset [role='radiogroup']");
  var colorGroup = null, sizeGroup = null;
  groups.forEach(function (g) {
    if (g.querySelector(".chip")) sizeGroup = sizeGroup || g; else colorGroup = colorGroup || g;
  });
  var sizeSet = sizeGroup && sizeGroup.closest("fieldset");
  var msg = sizeSet && sizeSet.querySelector("[aria-live]");
  if (msg) msg.classList.add("vp-msg");

  /* radio groups: click and arrow keys */
  function radios(g, onPick) {
    if (!g) return;
    var items = [].slice.call(g.querySelectorAll("[role='radio']"));
    function set(b) {
      items.forEach(function (x) { var on = x === b; x.setAttribute("aria-checked", on ? "true" : "false"); x.tabIndex = on ? 0 : -1; });
      onPick(b);
    }
    var cur = items.filter(function (x) { return x.getAttribute("aria-checked") === "true"; })[0];
    items.forEach(function (x) { x.tabIndex = x === cur || (!cur && x === items.filter(function (y) { return !y.disabled; })[0]) ? 0 : -1; });
    items.forEach(function (b) {
      b.addEventListener("click", function () { if (!b.disabled) set(b); });
      b.addEventListener("keydown", function (e) {
        var k = e.key, rtl = document.dir === "rtl" || document.documentElement.dir === "rtl";
        var step = k === "ArrowDown" || k === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : k === "ArrowUp" || k === (rtl ? "ArrowRight" : "ArrowLeft") ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        var live = items.filter(function (x) { return !x.disabled; }), i = live.indexOf(b);
        var nx = live[(i + step + live.length) % live.length];
        nx.focus(); set(nx);
      });
    });
  }

  var color = null, size = null;
  var colorLabel = colorGroup && colorGroup.closest("fieldset").querySelector("legend .font-normal");
  function readColor(b) {
    return { key: b.getAttribute("data-key") || b.getAttribute("aria-label"), ar: b.getAttribute("data-ar") || b.getAttribute("aria-label"), en: b.getAttribute("data-en") || b.getAttribute("aria-label") };
  }
  radios(colorGroup, function (b) { color = readColor(b); if (colorLabel) colorLabel.textContent = ar ? color.ar : color.en; });
  var firstColor = colorGroup && colorGroup.querySelector("[aria-checked='true']");
  if (firstColor) color = readColor(firstColor);
  radios(sizeGroup, function (b) {
    size = b.textContent.trim();
    if (sizeSet) sizeSet.classList.remove("vp-need");
    if (msg) msg.textContent = "";
  });

  /* quantity */
  var qty = 1, MAX = 10;
  var qBox = [].slice.call(document.querySelectorAll("main button[aria-label='-']")).map(function (b) { return b.parentElement; })[0];
  var qDec = qBox && qBox.querySelector("button[aria-label='-']"), qInc = qBox && qBox.querySelector("button[aria-label='+']"), qOut = qBox && qBox.querySelector("span");
  if (qDec) { qDec.setAttribute("aria-label", ar ? "قلل الكمية" : "Decrease quantity"); qInc.setAttribute("aria-label", ar ? "زود الكمية" : "Increase quantity"); }
  function showQty() { if (!qOut) return; qOut.textContent = C.fmt(qty); qDec.disabled = qty <= 1; qInc.disabled = qty >= MAX; }
  if (qDec) {
    qDec.addEventListener("click", function () { if (qty > 1) { qty--; showQty(); } });
    qInc.addEventListener("click", function () { if (qty < MAX) { qty++; showQty(); } });
    showQty();
  }

  function needSize() {
    if (size) return false;
    if (msg) msg.textContent = T.pick;
    if (sizeSet) {
      sizeSet.classList.remove("vp-need"); void sizeSet.offsetWidth; sizeSet.classList.add("vp-need");
      var r = sizeSet.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight) sizeSet.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      var f = sizeGroup.querySelector("[role='radio']:not([disabled])");
      if (f) f.focus({ preventScroll: true });
    }
    return true;
  }
  function addNow() {
    C.add({
      id: P.id, name: P.name, price: P.price, image: P.image, url: P.url, size: size,
      colorKey: color ? color.key : "", color: color ? { ar: color.ar, en: color.en } : ""
    }, qty);
  }

  var btns = main.querySelectorAll("button");
  var addBtn = btns[0], buyBtn = btns[1];
  addBtn.addEventListener("click", function () {
    if (needSize()) return;
    addNow();
    C.open();
  });
  buyBtn.addEventListener("click", function () {
    if (needSize()) return;
    addNow();
    location.href = T.checkout;
  });
  /* the bar that sticks to the bottom on phones */
  var bar = document.querySelector("#buy-bar button");
  if (bar) bar.addEventListener("click", function () {
    if (needSize()) return;
    addNow();
    C.open();
  });
})();
