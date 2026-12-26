/* VOLK checkout (static site, checkout.html and en-checkout.html).
   Reads the cart, works out shipping from the governorate table in store-config.js,
   checks the fields, then on "Confirm order": sends the order to the store's Google sheet (ORDER_URL).
   If the sheet answers {"ok":true}: empties the cart and shows the confirmation in place of the form.
   Otherwise (or on a network error): shows a short message with a WhatsApp button carrying the
   ready-made order message, and keeps the cart.
   Needs store-config.js and cart.js loaded before it. */
(function () {
  var form = document.getElementById("co-form");
  if (!form || !window.VolkCart) return;
  var C = window.VolkCart, ar = C.lang === "ar", L = C.lang;
  var GOV = window.SHIPPING_BY_GOVERNORATE || [];
  var WA = String(window.STORE_WHATSAPP || "").replace(/\D/g, "");
  var ORDER_URL = "https://script.google.com/macros/s/AKfycbxuhrvXtBP0r7pL1Kewy0iUV3oARKLTjehw6Ot8ahhEQXua1wB8IFXFJN9H3hYyn4gz/exec";
  var ORDER_TIMEOUT = 25000;
  var WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z"/></svg>';
  var T = ar ? {
    shop: "shop.html", home: "index.html",
    fail: "مقدرناش نسجل طلبك، ابعتلنا على واتساب", failWa: "ابعت الطلب على واتساب",
    ok: { title: "تم استلام طلبك", summary: "ملخص الطلب", more: "كمّل تسوق",
      call: "هنكلمك على الرقم اللي كتبته خلال " + C.fmt(+window.CONFIRM_HOURS || 48) + " ساعة لتأكيد الطلب.",
      pay: function (a, b) { return "الدفع عند الاستلام، والشحن " + a + "–" + b + " أيام عمل."; } },
    choose: "اختار المحافظة", pending: "اختار المحافظة",
    req: "الخانة دي مطلوبة", name: "اكتب اسمك بالكامل", phone: "اكتب رقم موبايل مصري ١١ رقم يبدأ بـ 010 أو 011 أو 012 أو 015",
    gov: "اختار المحافظة", area: "اكتب المدينة أو الحي", address: "اكتب العنوان بالتفصيل", email: "الإيميل مش مكتوب صح",
    confirm: "أكّد الطلب", sending: "جاري إرسال الطلب…",
    size: "المقاس", color: "اللون",
    msg: { head: "طلب جديد من موقع VOLK", no: "رقم الطلب", name: "الاسم", phone: "الموبايل", email: "الإيميل", gov: "المحافظة",
      area: "المدينة/الحي", address: "العنوان", notes: "ملاحظات", items: "المنتجات", sub: "مجموع المنتجات", ship: "الشحن",
      total: "الإجمالي", pay: "الدفع: عند الاستلام", cur: "ج.م", free: "مجاني", pre: "طلب مسبق:" }
  } : {
    shop: "en-shop.html", home: "en.html",
    fail: "We couldn't record your order. Please send it to us on WhatsApp.", failWa: "Send the order on WhatsApp",
    ok: { title: "We've received your order", summary: "Order summary", more: "Keep shopping",
      call: "We'll call you on the number you entered within " + (+window.CONFIRM_HOURS || 48) + " hours to confirm the order.",
      pay: function (a, b) { return "Cash on delivery. Shipping takes " + a + "–" + b + " working days."; } },
    choose: "Choose your governorate", pending: "Choose a governorate",
    req: "This field is required", name: "Enter your full name", phone: "Enter an 11-digit Egyptian mobile number starting with 010, 011, 012 or 015",
    gov: "Choose your governorate", area: "Enter your city or district", address: "Enter your full address", email: "This email doesn't look right",
    confirm: "Confirm order", sending: "Sending your order…",
    size: "Size", color: "Colour",
    msg: { head: "New order from the VOLK website", no: "Order number", name: "Name", phone: "Mobile", email: "Email", gov: "Governorate",
      area: "City/district", address: "Address", notes: "Notes", items: "Items", sub: "Items total", ship: "Shipping",
      total: "Total", pay: "Payment: cash on delivery", cur: "EGP", free: "free", pre: "Pre-order:" }
  };

  var cart = C.read();
  if (!cart.length) { location.replace(T.shop); return; }
  addEventListener("pageshow", function (e) { if (e.persisted && !C.read().length) location.replace(T.shop); });

  var $ = function (id) { return document.getElementById(id); };
  var F = { fullName: $("f-fullName"), phone: $("f-phone"), email: $("f-email"), gov: $("f-gov"), area: $("f-area"), address: $("f-address"), notes: $("f-notes") };
  var send = $("co-send"), sending = false;

  /* governorates */
  F.gov.innerHTML = '<option value="">' + T.choose + "</option>" + GOV.map(function (g) {
    return '<option value="' + C.esc(g.id) + '">' + C.esc(g[L] || g.ar) + " · " + C.money(g.fee) + "</option>";
  }).join("");
  if (govById(C.savedGov())) F.gov.value = C.savedGov();
  function govById(id) { for (var i = 0; i < GOV.length; i++) if (GOV[i].id === id) return GOV[i]; return null; }

  /* summary */
  function renderSummary() {
    cart = C.read();
    if (!cart.length) { if (!sending) location.replace(T.shop); return; }
    $("co-lines").innerHTML = cart.map(function (i) {
      var c = C.pick(i.color);
      return '<li><div class="co-thumb"><img src="' + C.esc(i.image || "") + '" alt=""></div><div class="co-li"><p class="co-n">' + C.esc(C.pick(i.name)) +
        '</p><p class="co-m">' + (c ? C.esc(c) + " · " : "") + '<span class="num">' + C.esc(i.size) + '</span> · <span class="num">×' + C.fmt(i.qty) +
        "</span></p>" + (C.pick(i.preorder) ? '<p class="co-m">' + T.msg.pre + " " + C.esc(C.pick(i.preorder)) + "</p>" : "") +
        '</div><p class="co-lp num">' + C.money(C.linePrice(i, cart)) + "</p></li>";
    }).join("");
    var sub = C.subtotal(cart), g = govById(F.gov.value);
    $("co-sub").textContent = C.money(sub);
    var ship = $("co-ship"), total = $("co-total");
    var fee = g ? C.shipFee(g.id, sub) : null;
    if (g) {
      ship.textContent = fee ? C.money(fee) : T.msg.free; ship.classList.remove("co-pending");
      total.textContent = C.money(sub + fee); total.classList.remove("co-pending");
      send.textContent = T.confirm + " · " + C.money(sub + fee);
    } else if (C.freeMin && sub >= C.freeMin) {
      ship.textContent = T.msg.free; ship.classList.remove("co-pending");
      total.textContent = C.money(sub); total.classList.remove("co-pending");
      send.textContent = T.confirm;
    } else {
      ship.textContent = T.pending; ship.classList.add("co-pending");
      total.textContent = C.money(sub) + " + " + (ar ? "الشحن" : "shipping"); total.classList.add("co-pending");
      send.textContent = T.confirm;
    }
  }
  F.gov.addEventListener("change", function () { C.saveGov(F.gov.value); renderSummary(); check("gov"); });
  document.addEventListener("volk:cart", function () { if (!sending) renderSummary(); });
  var edit = $("co-edit");
  if (edit) edit.addEventListener("click", function () { C.open(); });

  /* checks */
  function digits(s) {
    return String(s).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; })
      .replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 1776; });
  }
  function cleanPhone(s) {
    var p = digits(s).replace(/[\s\-().]/g, "");
    if (/^\+20/.test(p)) p = "0" + p.slice(3); else if (/^0020/.test(p)) p = "0" + p.slice(4);
    return p;
  }
  var rules = {
    fullName: function (v) { return v.trim().length >= 2 ? "" : v.trim() ? T.name : T.req; },
    phone: function (v) { return !v.trim() ? T.req : /^01[0125]\d{8}$/.test(cleanPhone(v)) ? "" : T.phone; },
    email: function (v) { return !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : T.email; },
    gov: function (v) { return govById(v) ? "" : T.gov; },
    area: function (v) { return v.trim().length >= 2 ? "" : T.area; },
    address: function (v) { return v.trim().length >= 5 ? "" : T.address; }
  };
  var touched = {};
  function check(k) {
    var err = rules[k](F[k].value), box = $("e-" + k);
    F[k].setAttribute("aria-invalid", err ? "true" : "false");
    if (box) box.textContent = err;
    return !err;
  }
  Object.keys(rules).forEach(function (k) {
    F[k].addEventListener("blur", function () { if (F[k].value.trim() || touched[k]) { touched[k] = 1; check(k); } });
    F[k].addEventListener("input", function () { if (touched[k]) check(k); });
  });

  /* order */
  function orderNo() {
    var a = new Uint32Array(1), r;
    try { crypto.getRandomValues(a); r = String(a[0] % 1000000); } catch (e) { r = String(Math.floor(Math.random() * 1000000)); }
    while (r.length < 6) r = "0" + r;
    return "VOLK-" + r;
  }
  function plain(n) { return new Intl.NumberFormat("en-US").format(n) + " " + T.msg.cur; }
  function waText(o) {
    var m = T.msg, out = [m.head, m.no + ": " + o.no, "",
      m.name + ": " + o.customer.name, m.phone + ": " + o.customer.phone];
    if (o.customer.email) out.push(m.email + ": " + o.customer.email);
    out.push(m.gov + ": " + o.customer.gov, m.area + ": " + o.customer.area, m.address + ": " + o.customer.address);
    if (o.customer.notes) out.push(m.notes + ": " + o.customer.notes);
    out.push("", m.items + ":");
    o.items.forEach(function (i) {
      out.push("- " + i.name + " | " + T.size + " " + i.size + (i.color ? " | " + T.color + " " + i.color : "") + " | ×" + i.qty + " | " + plain(i.line) +
        (i.preorder ? " | " + m.pre + " " + i.preorder : ""));
    });
    out.push("", m.sub + ": " + plain(o.subtotal), m.ship + ": " + (o.shipping ? plain(o.shipping) : m.free), m.total + ": " + plain(o.total), m.pay);
    return out.join("\n");
  }

  /* the order is recorded on the store's Google sheet (Apps Script). text/plain keeps it a "simple" request,
     so the browser sends no CORS preflight, which Google would refuse. */
  function payload(o) {
    var c = o.customer;
    return {
      name: c.name, phone: c.phone, governorate: c.gov,
      address: c.area ? c.area + "، " + c.address : c.address,
      items: o.items.map(function (i) {
        return i.name + " | " + T.size + " " + i.size + (i.color ? " | " + T.color + " " + i.color : "") + " | ×" + i.qty + " | " + plain(i.line) +
          (i.preorder ? " | " + T.msg.pre + " " + i.preorder : "");
      }).join("\n"),
      total: o.total,
      notes: c.notes || "",
      no: o.no,
      email: c.email
    };
  }
  function postOrder(o) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ORDER_TIMEOUT) : 0;
    return fetch(ORDER_URL, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload(o)), redirect: "follow", signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.text(); }).then(function (t) {
      clearTimeout(timer);
      var j = null; try { j = JSON.parse(t); } catch (e) {}
      return !!(j && j.ok === true);
    }, function () { clearTimeout(timer); return false; });
  }

  /* success: the confirmation takes the place of the form and the cart */
  function showDone(o) {
    var E = C.esc, M = C.money, D = window.DELIVERY_DAYS || { from: 3, to: 5 }, k = T.ok;
    var h = '<h1 class="display text-5xl sm:text-7xl" tabindex="-1">' + k.title + "</h1>" +
      '<p class="mt-4 text-sm text-mute">' + T.msg.no + '</p><p class="oc-no num" dir="ltr">' + E(o.no) + "</p>" +
      '<p class="oc-confirm">' + k.call + "</p>" +
      '<p class="mt-3 font-semibold">' + k.pay(C.fmt(D.from), C.fmt(D.to)) + "</p>" +
      '<div class="oc-box"><h2 class="display">' + k.summary + '</h2><ul class="co-lines" style="margin-top:0">' + o.items.map(function (i) {
        return '<li><div class="co-thumb">' + (i.image ? '<img src="' + E(i.image) + '" alt="">' : "") + '</div><div class="co-li"><p class="co-n">' + E(i.name) +
          '</p><p class="co-m">' + (i.color ? E(i.color) + " · " : "") + T.size + ' <span class="num">' + E(i.size) + '</span> · <span class="num">×' + C.fmt(i.qty) +
          "</span></p>" + (i.preorder ? '<p class="co-m">' + T.msg.pre + " " + E(i.preorder) + "</p>" : "") + '</div><p class="co-lp num">' + M(i.line) + "</p></li>";
      }).join("") + '</ul><dl class="co-dl"><div><dt>' + T.msg.ship + " (" + E(o.customer.gov) + ')</dt><dd class="num">' + (o.shipping ? M(o.shipping) : T.msg.free) +
      '</dd></div><div class="co-total"><dt>' + T.msg.total + '</dt><dd class="num">' + M(o.total) + "</dd></div></dl></div>" +
      '<div class="oc-actions"><a class="btn btn-solid" href="' + T.home + '">' + k.more + "</a></div>";
    var wrap = form.parentNode;
    wrap.innerHTML = '<div class="max-w-2xl">' + h + "</div>";
    scrollTo(0, 0);
    var h1 = wrap.querySelector("h1"); if (h1) try { h1.focus({ preventScroll: true }); } catch (e) {}
  }

  /* failure: short message under the button, with WhatsApp and the same ready-made message as before */
  function showFail(o) {
    var box = $("co-fail");
    if (!box) { box = document.createElement("div"); box.id = "co-fail"; box.className = "oc-warn"; box.setAttribute("role", "alert"); send.parentNode.insertBefore(box, send.nextSibling); }
    box.innerHTML = "<p>" + T.fail + "</p>" + (o.waReady ? '<a class="btn btn-solid w-full mt-3 oc-wa" href="' + C.esc(o.waUrl) + '" target="_blank" rel="noopener">' + WA_ICON + T.failWa + "</a>" : "");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var firstBad = null;
    Object.keys(rules).forEach(function (k) { touched[k] = 1; if (!check(k) && !firstBad) firstBad = F[k]; });
    if (firstBad) { firstBad.focus(); return; }
    cart = C.read();
    if (!cart.length) { location.replace(T.shop); return; }

    sending = true;
    send.disabled = true;
    send.setAttribute("aria-busy", "true");
    send.textContent = T.sending;
    var old = $("co-fail"); if (old) old.parentNode.removeChild(old);

    var g = govById(F.gov.value), sub = C.subtotal(cart), fee = C.shipFee(g.id, sub);
    var o = {
      no: orderNo(), at: new Date().toISOString(), lang: L,
      customer: {
        name: F.fullName.value.trim(), phone: cleanPhone(F.phone.value), email: F.email.value.trim(),
        gov: g[L] || g.ar, area: F.area.value.trim(), address: F.address.value.trim(), notes: F.notes ? F.notes.value.trim() : ""
      },
      items: cart.map(function (i) {
        return { name: C.pick(i.name), size: i.size, color: C.pick(i.color), qty: i.qty, price: C.unitPrice(i, cart), line: C.linePrice(i, cart),
          preorder: C.pick(i.preorder), image: i.image || "" };
      }),
      subtotal: sub, shipping: fee, total: sub + fee
    };
    o.text = waText(o);
    o.waReady = /^\d{10,15}$/.test(WA);
    o.waUrl = o.waReady ? "https://wa.me/" + WA + "?text=" + encodeURIComponent(o.text) : "";

    postOrder(o).then(function (ok) {
      if (ok) {
        o.recorded = true;
        try { localStorage.setItem("volk_last_order", JSON.stringify(o)); } catch (err) {}
        C.clear();
        showDone(o);
        if (window.showBag) window.showBag({ order: o });
      } else {
        sending = false;
        send.disabled = false;
        send.removeAttribute("aria-busy");
        renderSummary();
        showFail(o);
      }
    });
  });

  renderSummary();
})();
