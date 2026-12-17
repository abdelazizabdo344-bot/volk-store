/* VOLK checkout (static site, checkout.html and en-checkout.html).
   Reads the cart, works out shipping from the governorate table in store-config.js,
   checks the fields, then on "Confirm order": saves the order, opens WhatsApp on the store number
   with the whole order written out, empties the cart and opens the confirmation page.
   Needs store-config.js and cart.js loaded before it. */
(function () {
  var form = document.getElementById("co-form");
  if (!form || !window.VolkCart) return;
  var C = window.VolkCart, ar = C.lang === "ar", L = C.lang;
  var GOV = window.SHIPPING_BY_GOVERNORATE || [];
  var WA = String(window.STORE_WHATSAPP || "").replace(/\D/g, "");
  var T = ar ? {
    shop: "shop.html", done: "order.html",
    choose: "اختار المحافظة", pending: "اختار المحافظة",
    req: "الخانة دي مطلوبة", name: "اكتب اسمك بالكامل", phone: "اكتب رقم موبايل مصري ١١ رقم يبدأ بـ 010 أو 011 أو 012 أو 015",
    gov: "اختار المحافظة", area: "اكتب المدينة أو الحي", address: "اكتب العنوان بالتفصيل", email: "الإيميل مش مكتوب صح",
    confirm: "أكّد الطلب", sending: "جاري إرسال الطلب…",
    size: "المقاس", color: "اللون",
    msg: { head: "طلب جديد من موقع VOLK", no: "رقم الطلب", name: "الاسم", phone: "الموبايل", email: "الإيميل", gov: "المحافظة",
      area: "المدينة/الحي", address: "العنوان", notes: "ملاحظات", items: "المنتجات", sub: "مجموع المنتجات", ship: "الشحن",
      total: "الإجمالي", pay: "الدفع: عند الاستلام", cur: "ج.م", free: "مجاني", pre: "طلب مسبق، الشحن يبدأ" }
  } : {
    shop: "en-shop.html", done: "en-order.html",
    choose: "Choose your governorate", pending: "Choose a governorate",
    req: "This field is required", name: "Enter your full name", phone: "Enter an 11-digit Egyptian mobile number starting with 010, 011, 012 or 015",
    gov: "Choose your governorate", area: "Enter your city or district", address: "Enter your full address", email: "This email doesn't look right",
    confirm: "Confirm order", sending: "Sending your order…",
    size: "Size", color: "Colour",
    msg: { head: "New order from the VOLK website", no: "Order number", name: "Name", phone: "Mobile", email: "Email", gov: "Governorate",
      area: "City/district", address: "Address", notes: "Notes", items: "Items", sub: "Items total", ship: "Shipping",
      total: "Total", pay: "Payment: cash on delivery", cur: "EGP", free: "free", pre: "Pre-order, ships from" }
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
    var dt = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }, r = "";
    var a = new Uint32Array(1);
    try { crypto.getRandomValues(a); r = String(a[0] % 10000); } catch (e) { r = String(Math.floor(Math.random() * 10000)); }
    while (r.length < 4) r = "0" + r;
    return "VK-" + String(dt.getFullYear()).slice(2) + p(dt.getMonth() + 1) + p(dt.getDate()) + "-" + r;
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
    try { localStorage.setItem("volk_last_order", JSON.stringify(o)); } catch (err) {}

    var opened = null;
    if (o.waReady) { try { opened = window.open(o.waUrl, "_blank"); if (opened) opened.opener = null; } catch (err) {} }
    o.waOpened = !!opened;
    try { localStorage.setItem("volk_last_order", JSON.stringify(o)); } catch (err) {}

    C.clear();
    location.href = T.done + "?no=" + encodeURIComponent(o.no);
  });

  renderSummary();
})();
