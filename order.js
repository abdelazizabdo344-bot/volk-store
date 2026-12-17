/* VOLK order confirmation (static site, order.html and en-order.html).
   Shows the last order saved by checkout.js: its number, the items, the address and the totals,
   plus a button that opens WhatsApp again with the same message. */
(function () {
  var box = document.getElementById("oc");
  if (!box || !window.VolkCart) return;
  var C = window.VolkCart, ar = C.lang === "ar";
  var T = ar ? {
    title: "طلبك اتسجل", no: "رقم الطلب", none: "مفيش طلب نعرضه هنا.", shop: "روح للمتجر", more: "كمل تسوق", shopUrl: "shop.html",
    sent: "واتساب اتفتح برسالة فيها كل تفاصيل طلبك. الطلب بيوصلنا لما تدوس إرسال في واتساب.",
    notOpened: "لو واتساب ما اتفتحش، دوس على الزرار اللي تحت علشان تبعت الطلب. الطلب بيوصلنا لما تدوس إرسال في واتساب.",
    wa: "ابعت الطلب على واتساب", noWa: "رقم واتساب المتجر لسه مش متظبط، فالطلب ده ما اتبعتش لحد. (للتجربة بس)",
    items: "المنتجات", deliver: "التوصيل", size: "المقاس", sub: "مجموع المنتجات", ship: "الشحن", total: "الإجمالي",
    pay: "الدفع عند الاستلام", call: "هنكلمك على", free: "مجاني", pre: "طلب مسبق، الشحن يبدأ",
    confirm: function (h) { return "هنكلمك أو نبعتلك واتساب لتأكيد الطلب قبل الشحن. لو مقدرناش نأكد في " + h + " ساعة، الطلب بيتلغي تلقائيًا."; }
  } : {
    title: "Your order is in", no: "Order number", none: "There's no order to show here.", shop: "Go to the shop", more: "Keep shopping", shopUrl: "en-shop.html",
    sent: "WhatsApp opened with your full order written out. We receive the order once you press send in WhatsApp.",
    notOpened: "If WhatsApp didn't open, press the button below to send your order. We receive it once you press send in WhatsApp.",
    wa: "Send the order on WhatsApp", noWa: "The store's WhatsApp number isn't set yet, so this order wasn't sent to anyone. (test only)",
    items: "Items", deliver: "Delivery", size: "Size", sub: "Items total", ship: "Shipping", total: "Total",
    pay: "Cash on delivery", call: "We'll call you on", free: "Free", pre: "Pre-order, ships from",
    confirm: function (h) { return "We'll call you or send you a WhatsApp message to confirm the order before shipping. If we can't confirm it within " + h + " hours, the order is cancelled automatically."; }
  };
  var waIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z"/></svg>';

  var o = null;
  try { o = JSON.parse(localStorage.getItem("volk_last_order") || "null"); } catch (e) {}
  var want = new URLSearchParams(location.search).get("no");
  if (!o || !o.no || (want && want !== o.no)) {
    box.innerHTML = '<h1 class="display text-5xl sm:text-7xl">' + T.title + '</h1><p class="mt-6">' + T.none +
      '</p><div class="oc-actions"><a class="btn btn-solid" href="' + T.shopUrl + '">' + T.shop + "</a></div>";
    return;
  }
  var E = C.esc, M = C.money, c = o.customer || {};
  var h = '<h1 class="display text-5xl sm:text-7xl">' + T.title + '</h1>' +
    '<p class="mt-4 text-sm text-mute">' + T.no + '</p><p class="oc-no num" dir="ltr">' + E(o.no) + "</p>";
  if (!o.waReady) h += '<p class="oc-warn">' + T.noWa + "</p>";
  else h += '<p class="mt-6 leading-relaxed">' + (o.waOpened ? T.sent : T.notOpened) + "</p>";
  h += '<p class="oc-confirm">' + T.confirm(C.fmt(+window.CONFIRM_HOURS || 48)) + "</p>";
  h += '<div class="oc-actions">';
  if (o.waReady) h += '<a class="btn btn-solid oc-wa" href="' + E(o.waUrl) + '" target="_blank" rel="noopener">' + waIcon + T.wa + "</a>";
  h += '<a class="btn btn-ghost" href="' + T.shopUrl + '">' + T.more + "</a></div>";

  h += '<div class="oc-box"><h2 class="display">' + T.items + '</h2><ul class="co-lines" style="margin-top:0">' + (o.items || []).map(function (i) {
    return '<li><div class="co-thumb">' + (i.image ? '<img src="' + E(i.image) + '" alt="">' : "") + '</div><div class="co-li"><p class="co-n">' + E(i.name) +
      '</p><p class="co-m">' + (i.color ? E(i.color) + " · " : "") + T.size + ' <span class="num">' + E(i.size) + '</span> · <span class="num">×' + C.fmt(i.qty) +
      "</span></p>" + (i.preorder ? '<p class="co-m">' + T.pre + " " + E(i.preorder) + "</p>" : "") + '</div><p class="co-lp num">' + M(i.line != null ? i.line : i.price * i.qty) + "</p></li>";
  }).join("") + '</ul><dl class="co-dl"><div><dt>' + T.sub + '</dt><dd class="num">' + M(o.subtotal) + '</dd></div><div><dt>' + T.ship + " (" + E(c.gov) + ')</dt><dd class="num">' +
    (o.shipping ? M(o.shipping) : T.free) + '</dd></div><div class="co-total"><dt>' + T.total + '</dt><dd class="num">' + M(o.total) + "</dd></div></dl></div>";

  h += '<div class="oc-box"><h2 class="display">' + T.deliver + "</h2><p><strong>" + E(c.name) + '</strong></p><p>' + T.call + ' <span class="num" dir="ltr">' + E(c.phone) + "</span></p>" +
    (c.email ? '<p dir="ltr" style="text-align:start">' + E(c.email) + "</p>" : "") + "<p>" + E(c.gov) + " · " + E(c.area) + "</p><p>" + E(c.address) + "</p>" +
    (c.notes ? '<p class="text-mute">' + E(c.notes) + "</p>" : "") + '<p class="mt-3 font-semibold">' + T.pay + "</p></div>";
  box.innerHTML = h;
})();
