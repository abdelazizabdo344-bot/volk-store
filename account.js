/* VOLK customer account: sign in with Google, or with mobile number + password.
   Sign-in is handled by Firebase Authentication (passwords are kept by Google's
   Firebase, never by this site or the sheet). Settings live in store-config.js
   (VOLK_AUTH). Until they are filled in, the page shows the forms switched off. */
(function () {
  var root = document.getElementById("acct");
  if (!root) return;
  var ar = (document.documentElement.lang || "ar").indexOf("ar") === 0;
  var CFG = (typeof VOLK_AUTH !== "undefined" && VOLK_AUTH) || {};
  var FB = CFG.firebase || {};
  var READY = !!(FB.apiKey && FB.authDomain && FB.projectId && FB.appId);
  var SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
  /* Mobile accounts are stored in Firebase under a made-up address on a domain
     that can never exist (.invalid), so nobody can receive mail for it. */
  var PHONE_DOMAIN = "@phone.volk.invalid";
  var WA = (typeof STORE_WHATSAPP !== "undefined" && STORE_WHATSAPP) || "";

  var T = ar ? {
    title: "حسابي", hi: "أهلاً، ", lead: "ادخل بحساب جوجل أو برقم موبايلك، علشان نعرفك ونسهّل طلباتك الجاية.",
    google: "ادخل بحساب جوجل", or: "أو برقم الموبايل",
    tabIn: "دخول", tabUp: "حساب جديد",
    name: "الاسم", phone: "رقم الموبايل", pass: "الباسورد", pass2: "اكتب الباسورد تاني",
    phoneHint: "رقم موبايل مصري ١١ رقم يبدأ بـ 010 أو 011 أو 012 أو 015",
    passHint: "٨ حروف أو أرقام على الأقل",
    doIn: "ادخل", doUp: "اعمل حساب", wait: "لحظة…",
    forgot: "نسيت الباسورد؟ ابعتلنا على واتساب", forgotMsg: "أهلاً VOLK، نسيت باسورد حسابي على الموقع. رقمي: ",
    off: "تسجيل الدخول بيتجهز وهيشتغل قريب. لحد ما يشتغل، تقدر تطلب عادي من غير حساب.",
    out: "تسجيل الخروج", orders: "طلباتك", noOrders: "لسه مفيش طلبات على الجهاز ده.", shop: "المتجر",
    lastOrder: "آخر طلب من الجهاز ده", ordNo: "رقم الطلب", total: "الإجمالي",
    ordersNote: "الطلبات بتظهر هنا من الجهاز اللي اتطلبت منه. لأي سؤال عن طلب، ابعتلنا رقمه على واتساب.",
    via: { google: "داخل بحساب جوجل", phone: "داخل برقم الموبايل" },
    e: {
      name: "اكتب اسمك", phone: "اكتب رقم موبايل مصري صحيح من ١١ رقم", pass: "الباسورد لازم يكون ٨ حروف أو أرقام على الأقل",
      pass2: "الباسوردين مش زي بعض", exists: "الرقم ده عليه حساب بالفعل. ادخل بيه من «دخول».",
      wrong: "الرقم أو الباسورد غلط.", many: "محاولات كتير. استنى شوية وجرب تاني.",
      net: "مفيش اتصال بالنت. جرب تاني.", popup: "المتصفح منع نافذة جوجل. اسمح بالنوافذ المنبثقة وجرب تاني.",
      setup: "تسجيل الدخول لسه مش متفعل على الموقع.", other: "حصلت مشكلة. جرب تاني."
    }
  } : {
    title: "My account", hi: "Hi, ", lead: "Sign in with Google or with your mobile number, so we know you and your next orders are quicker.",
    google: "Continue with Google", or: "or with your mobile number",
    tabIn: "Sign in", tabUp: "New account",
    name: "Name", phone: "Mobile number", pass: "Password", pass2: "Password again",
    phoneHint: "Egyptian mobile, 11 digits starting with 010, 011, 012 or 015",
    passHint: "At least 8 characters",
    doIn: "Sign in", doUp: "Create account", wait: "One moment…",
    forgot: "Forgot your password? Message us on WhatsApp", forgotMsg: "Hi VOLK, I forgot my website password. My number: ",
    off: "Sign-in is being set up and will work soon. Until then, you can order without an account.",
    out: "Sign out", orders: "Your orders", noOrders: "No orders from this device yet.", shop: "Shop",
    lastOrder: "Last order from this device", ordNo: "Order number", total: "Total",
    ordersNote: "Orders show here on the device they were placed from. For any question about an order, send us its number on WhatsApp.",
    via: { google: "Signed in with Google", phone: "Signed in with your mobile number" },
    e: {
      name: "Enter your name", phone: "Enter a valid 11-digit Egyptian mobile number", pass: "The password needs at least 8 characters",
      pass2: "The passwords don't match", exists: "This number already has an account. Use Sign in.",
      wrong: "Wrong number or password.", many: "Too many tries. Wait a little and try again.",
      net: "No internet connection. Try again.", popup: "Your browser blocked the Google window. Allow pop-ups and try again.",
      setup: "Sign-in isn't switched on for the site yet.", other: "Something went wrong. Try again."
    }
  };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return new Intl.NumberFormat(ar ? "ar-EG" : "en-US").format(n); }
  function money(n) { return ar ? fmt(n) + " ج.م" : "EGP " + fmt(n); }
  function digits(s) {
    return String(s || "").replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }).replace(/\D/g, "");
  }
  /* -> "01xxxxxxxxx" or "" */
  function cleanPhone(s) {
    var d = digits(s);
    if (d.indexOf("0020") === 0) d = d.slice(4); else if (d.indexOf("20") === 0 && d.length === 12) d = d.slice(2);
    if (d.length === 10 && d.charAt(0) === "1") d = "0" + d;
    return /^01[0125]\d{8}$/.test(d) ? d : "";
  }
  function phoneEmail(p) { return "20" + p.slice(1) + PHONE_DOMAIN; }
  function phoneFromEmail(e) {
    e = String(e || "");
    if (e.slice(-PHONE_DOMAIN.length) !== PHONE_DOMAIN) return "";
    return "0" + e.slice(0, -PHONE_DOMAIN.length).slice(2);
  }
  function lastOrder() { try { return JSON.parse(localStorage.getItem("volk_last_order") || "null"); } catch (e) { return null; } }

  var GICON = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ac-g"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z"/></svg>';

  function field(id, label, attrs, hint) {
    return '<div class="ac-f"><label class="label" for="' + id + '">' + label + '</label><input id="' + id + '" class="field" ' + attrs + '>' +
      (hint ? '<p class="ac-hint">' + hint + '</p>' : "") + '<p class="ac-err" id="' + id + '-e" aria-live="polite"></p></div>';
  }

  /* ---------- signed-out view ---------- */
  var mode = "in";
  function renderForms(msg) {
    var dis = READY ? "" : " disabled";
    root.innerHTML =
      '<h1 class="display">' + T.title + '</h1><p class="vk-lead">' + T.lead + '</p>' +
      (READY ? "" : '<p class="ac-off" role="status">' + T.off + '</p>') +
      '<div class="ac-box">' +
      '<button type="button" id="ac-google" class="btn btn-ghost ac-google"' + dis + '>' + GICON + '<span>' + T.google + '</span></button>' +
      '<p class="ac-or"><span>' + T.or + '</span></p>' +
      '<div class="ac-tabs" role="tablist">' +
      '<button type="button" role="tab" id="ac-t-in" aria-selected="' + (mode === "in") + '">' + T.tabIn + '</button>' +
      '<button type="button" role="tab" id="ac-t-up" aria-selected="' + (mode === "up") + '">' + T.tabUp + '</button></div>' +
      '<form id="ac-form" novalidate>' +
      (mode === "up" ? field("ac-name", T.name, 'name="name" autocomplete="name"' + dis) : "") +
      field("ac-phone", T.phone, 'name="phone" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="01xxxxxxxxx"' + dis, mode === "up" ? T.phoneHint : "") +
      field("ac-pass", T.pass, 'name="password" type="password" dir="ltr" autocomplete="' + (mode === "up" ? "new-password" : "current-password") + '"' + dis, mode === "up" ? T.passHint : "") +
      (mode === "up" ? field("ac-pass2", T.pass2, 'name="password2" type="password" dir="ltr" autocomplete="new-password"' + dis) : "") +
      '<p class="ac-err ac-main" id="ac-msg" role="alert">' + (msg ? esc(msg) : "") + '</p>' +
      '<button type="submit" id="ac-send" class="btn btn-solid w-full"' + dis + '>' + (mode === "up" ? T.doUp : T.doIn) + '</button>' +
      (mode === "in" && WA ? '<a class="ac-forgot link-draw" id="ac-forgot" href="https://wa.me/' + esc(WA) + '?text=' + encodeURIComponent(T.forgotMsg) + '" target="_blank" rel="noopener">' + T.forgot + '</a>' : "") +
      '</form></div>' + ordersHtml();

    document.getElementById("ac-t-in").onclick = function () { if (mode !== "in") { mode = "in"; renderForms(); } };
    document.getElementById("ac-t-up").onclick = function () { if (mode !== "up") { mode = "up"; renderForms(); } };
    if (!READY) return;
    document.getElementById("ac-google").onclick = google;
    document.getElementById("ac-form").onsubmit = submit;
  }

  function ordersHtml() {
    var o = lastOrder(), body;
    if (o && o.no) {
      body = '<div class="ac-order"><p class="ac-o-h">' + T.lastOrder + '</p>' +
        '<dl><div><dt>' + T.ordNo + '</dt><dd dir="ltr" class="num">' + esc(o.no) + '</dd></div>' +
        (o.at ? '<div><dt>' + (ar ? "التاريخ" : "Date") + '</dt><dd class="num">' + esc(new Date(o.at).toLocaleDateString(ar ? "ar-EG" : "en-GB", { day: "numeric", month: "long", year: "numeric" })) + '</dd></div>' : "") +
        (typeof o.total === "number" ? '<div><dt>' + T.total + '</dt><dd class="num">' + money(o.total) + '</dd></div>' : "") +
        '</dl>' +
        (o.items && o.items.length ? '<ul>' + o.items.map(function (i) { return '<li>' + esc(i.name) + (i.size ? " · " + esc(i.size) : "") + (i.qty ? " · ×" + fmt(i.qty) : "") + '</li>'; }).join("") + '</ul>' : "") +
        '</div><p class="vk-note">' + T.ordersNote + '</p>';
    } else {
      body = '<p>' + T.noOrders + ' <a class="underline" href="' + (ar ? "shop.html" : "en-shop.html") + '">' + T.shop + '</a></p>';
    }
    return '<h2>' + T.orders + '</h2>' + body;
  }

  /* ---------- signed-in view ---------- */
  function renderUser(u) {
    var phone = phoneFromEmail(u.email);
    var name = u.displayName || (phone ? phone : (u.email || "").split("@")[0]);
    var via = phone ? T.via.phone : T.via.google;
    root.innerHTML =
      '<div class="ac-top"><h1 class="display">' + T.hi + esc(name) + '</h1>' +
      '<button type="button" id="ac-out" class="link-draw ac-outbtn">' + T.out + '</button></div>' +
      '<p class="vk-lead">' + via + ' · <span dir="ltr" class="num">' + esc(phone || u.email || "") + '</span></p>' + ordersHtml();
    document.getElementById("ac-out").onclick = function () { mode = "in"; auth.signOut(); };
  }

  /* ---------- errors ---------- */
  function errText(err) {
    var c = (err && err.code) || "";
    if (c === "auth/email-already-in-use") return T.e.exists;
    if (/wrong-password|user-not-found|invalid-credential|invalid-login-credentials|invalid-email/.test(c)) return T.e.wrong;
    if (c === "auth/weak-password") return T.e.pass;
    if (c === "auth/too-many-requests") return T.e.many;
    if (c === "auth/network-request-failed") return T.e.net;
    if (c === "auth/popup-blocked") return T.e.popup;
    if (/unauthorized-domain|operation-not-allowed|api-key|configuration-not-found|invalid-api-key/.test(c)) return T.e.setup;
    return T.e.other;
  }
  function setErr(id, text) {
    var p = document.getElementById(id + "-e"), i = document.getElementById(id);
    if (p) p.textContent = text || "";
    if (i) i.setAttribute("aria-invalid", text ? "true" : "false");
    return !text;
  }
  function busy(on) {
    var b = document.getElementById("ac-send"), g = document.getElementById("ac-google");
    if (b) { b.disabled = on; b.textContent = on ? T.wait : (mode === "up" ? T.doUp : T.doIn); }
    if (g) g.disabled = on;
  }
  function mainErr(t) { var m = document.getElementById("ac-msg"); if (m) m.textContent = t || ""; }

  /* ---------- sheet: new sign-ups only, never the password ---------- */
  function toSheet(u, method, name) {
    if (!CFG.sheetUrl) return Promise.resolve();
    return u.getIdToken().then(function (tok) {
      return fetch(CFG.sheetUrl, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ type: "customer", idToken: tok, method: method, name: name || u.displayName || "", lang: ar ? "ar" : "en" })
      });
    }).catch(function () {});
  }

  /* ---------- actions ---------- */
  var auth = null;
  function google() {
    mainErr("");
    var p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: "select_account" });
    busy(true);
    auth.signInWithPopup(p).then(function (r) {
      if (r && r.additionalUserInfo && r.additionalUserInfo.isNewUser) toSheet(r.user, "google");
    }).catch(function (err) {
      busy(false);
      var c = (err && err.code) || "";
      if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return;
      if (c === "auth/popup-blocked" || c === "auth/operation-not-supported-in-this-environment") {
        auth.signInWithRedirect(p).catch(function (e2) { mainErr(errText(e2)); });
        return;
      }
      mainErr(errText(err));
    });
  }

  function submit(e) {
    e.preventDefault();
    mainErr("");
    var up = mode === "up";
    var nameEl = document.getElementById("ac-name"), name = nameEl ? nameEl.value.trim() : "";
    var phone = cleanPhone(document.getElementById("ac-phone").value);
    var pass = document.getElementById("ac-pass").value;
    var p2El = document.getElementById("ac-pass2");
    var ok = true;
    if (up) ok = setErr("ac-name", name.length >= 2 ? "" : T.e.name) && ok;
    ok = setErr("ac-phone", phone ? "" : T.e.phone) && ok;
    ok = setErr("ac-pass", (up ? pass.length >= 8 : pass.length > 0) ? "" : T.e.pass) && ok;
    if (up) ok = setErr("ac-pass2", p2El.value === pass ? "" : T.e.pass2) && ok;
    if (!ok) { var bad = root.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return; }

    busy(true);
    var email = phoneEmail(phone);
    var job = up
      ? auth.createUserWithEmailAndPassword(email, pass).then(function (r) {
          return r.user.updateProfile({ displayName: name }).then(function () {
            renderUser(r.user);
            return toSheet(r.user, "phone", name);
          });
        })
      : auth.signInWithEmailAndPassword(email, pass);
    job.catch(function (err) { busy(false); mainErr(errText(err)); });
  }

  /* ---------- start ---------- */
  function load(src) {
    return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }

  renderForms();
  if (!READY) return;
  load(SDK + "firebase-app-compat.js").then(function () { return load(SDK + "firebase-auth-compat.js"); }).then(function () {
    if (!firebase.apps.length) firebase.initializeApp(FB);
    auth = firebase.auth();
    auth.languageCode = ar ? "ar" : "en";
    auth.getRedirectResult().then(function (r) {
      if (r && r.user && r.additionalUserInfo && r.additionalUserInfo.isNewUser) toSheet(r.user, "google");
    }).catch(function (err) { if (err && err.code) mainErr(errText(err)); });
    auth.onAuthStateChanged(function (u) {
      if (u) renderUser(u); else { busy(false); renderForms(); }
    });
  }).catch(function () { mainErr(T.e.net); });
})();
