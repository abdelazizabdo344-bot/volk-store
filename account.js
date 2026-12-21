/* VOLK customer account.
   - Sign in with Google, or with mobile number + password.
   - New account by mobile: the number is confirmed with a code sent by SMS, then the
     customer's password is added to the same account.
   - Forgot password: a code is sent by SMS to the number, then a new password is set.
   Sign-in is handled by Firebase Authentication (passwords and codes are handled by
   Google's Firebase, never by this site or the sheet). Settings live in store-config.js
   (VOLK_AUTH). Until they are filled in, the page shows the forms switched off. */
(function () {
  var root = document.getElementById("acct");
  if (!root) return;
  var ar = (document.documentElement.lang || "ar").indexOf("ar") === 0;
  var CFG = (typeof VOLK_AUTH !== "undefined" && VOLK_AUTH) || {};
  var FB = CFG.firebase || {};
  var READY = !!(FB.apiKey && FB.authDomain && FB.projectId && FB.appId);
  var SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
  /* Password logins use a made-up address on a domain that can never exist (.invalid),
     so no mail can ever be received for it. The real check is the SMS code. */
  var PHONE_DOMAIN = "@phone.volk.invalid";
  var RESEND_SEC = 60;

  var T = ar ? {
    title: "حسابي", hi: "أهلاً، ", lead: "ادخل بحساب جوجل أو برقم موبايلك، علشان نعرفك ونسهّل طلباتك الجاية.",
    google: "ادخل بحساب جوجل", or: "أو برقم الموبايل",
    tabIn: "دخول", tabUp: "حساب جديد", forgotTitle: "نسيت الباسورد",
    name: "الاسم", phone: "رقم الموبايل", pass: "الباسورد", pass2: "اكتب الباسورد تاني",
    newPass: "الباسورد الجديد", newPass2: "اكتب الباسورد الجديد تاني",
    phoneHint: "رقم موبايل مصري ١١ رقم يبدأ بـ 010 أو 011 أو 012 أو 015",
    passHint: "٨ حروف أو أرقام على الأقل",
    doIn: "ادخل", sendCode: "ابعتلي كود التأكيد", wait: "لحظة…",
    forgotLink: "نسيت الباسورد؟", back: "رجوع للدخول",
    forgotLead: "اكتب رقمك والباسورد الجديد، وهنبعتلك كود في رسالة علشان نتأكد إن الرقم بتاعك.",
    codeLead: function (p) { return "بعتنا كود من ٦ أرقام في رسالة على ‎" + p + "‎. اكتبه هنا."; },
    code: "كود التأكيد", confirm: "أكّد", resend: "ابعت الكود تاني", resendIn: function (s) { return "تقدر تطلب كود جديد بعد " + fmt(s) + " ثانية"; },
    changeNo: "غيّر الرقم",
    off: "تسجيل الدخول بيتجهز وهيشتغل قريب. لحد ما يشتغل، تقدر تطلب عادي من غير حساب.",
    passChanged: "الباسورد اتغير، وانت داخل دلوقتي.",
    out: "تسجيل الخروج", orders: "طلباتك", noOrders: "لسه مفيش طلبات على الجهاز ده.", shop: "المتجر",
    lastOrder: "آخر طلب من الجهاز ده", ordNo: "رقم الطلب", total: "الإجمالي", date: "التاريخ",
    ordersNote: "الطلبات بتظهر هنا من الجهاز اللي اتطلبت منه. لأي سؤال عن طلب، ابعتلنا رقمه على واتساب.",
    via: { google: "داخل بحساب جوجل", phone: "داخل برقم الموبايل" },
    e: {
      name: "اكتب اسمك", phone: "اكتب رقم موبايل مصري صحيح من ١١ رقم", pass: "الباسورد لازم يكون ٨ حروف أو أرقام على الأقل",
      passIn: "اكتب الباسورد", pass2: "الباسوردين مش زي بعض", code: "اكتب الكود اللي وصلك (٦ أرقام)",
      exists: "الرقم ده عليه حساب بالفعل. ادخل بيه، ولو نسيت الباسورد دوس «نسيت الباسورد؟».",
      noAccount: "مفيش حساب على الرقم ده. اعمل حساب جديد.",
      taken: "الرقم ده مستخدم في حساب تاني. ابعتلنا على واتساب وهنحلها.",
      unverified: "الحساب ده رقمه مش متأكد. اعمل حساب جديد بنفس الرقم، أو ابعتلنا على واتساب.",
      wrong: "الرقم أو الباسورد غلط.", badCode: "الكود غلط. راجعه وجرب تاني.", expired: "الكود انتهى. اطلب كود جديد.",
      many: "محاولات كتير. استنى شوية وجرب تاني.", quota: "مش قادرين نبعت رسايل دلوقتي. جرب بعد شوية.",
      net: "مفيش اتصال بالنت. جرب تاني.", popup: "المتصفح منع نافذة جوجل. اسمح بالنوافذ المنبثقة وجرب تاني.",
      captcha: "حصلت مشكلة في التحقق. حدّث الصفحة وجرب تاني.",
      setup: "تسجيل الدخول لسه مش متفعل على الموقع.", other: "حصلت مشكلة. جرب تاني."
    }
  } : {
    title: "My account", hi: "Hi, ", lead: "Sign in with Google or with your mobile number, so we know you and your next orders are quicker.",
    google: "Continue with Google", or: "or with your mobile number",
    tabIn: "Sign in", tabUp: "New account", forgotTitle: "Forgot password",
    name: "Name", phone: "Mobile number", pass: "Password", pass2: "Password again",
    newPass: "New password", newPass2: "New password again",
    phoneHint: "Egyptian mobile, 11 digits starting with 010, 011, 012 or 015",
    passHint: "At least 8 characters",
    doIn: "Sign in", sendCode: "Send me a code", wait: "One moment…",
    forgotLink: "Forgot your password?", back: "Back to sign in",
    forgotLead: "Enter your number and a new password. We'll text you a code to make sure the number is yours.",
    codeLead: function (p) { return "We texted a 6-digit code to " + p + ". Enter it here."; },
    code: "Code", confirm: "Confirm", resend: "Send the code again", resendIn: function (s) { return "You can ask for a new code in " + s + " seconds"; },
    changeNo: "Change number",
    off: "Sign-in is being set up and will work soon. Until then, you can order without an account.",
    passChanged: "Your password is changed and you're signed in.",
    out: "Sign out", orders: "Your orders", noOrders: "No orders from this device yet.", shop: "Shop",
    lastOrder: "Last order from this device", ordNo: "Order number", total: "Total", date: "Date",
    ordersNote: "Orders show here on the device they were placed from. For any question about an order, send us its number on WhatsApp.",
    via: { google: "Signed in with Google", phone: "Signed in with your mobile number" },
    e: {
      name: "Enter your name", phone: "Enter a valid 11-digit Egyptian mobile number", pass: "The password needs at least 8 characters",
      passIn: "Enter your password", pass2: "The passwords don't match", code: "Enter the 6-digit code you got",
      exists: "This number already has an account. Sign in with it, or tap Forgot your password?.",
      noAccount: "There's no account on this number. Create a new account.",
      taken: "This number is used by another account. Message us on WhatsApp and we'll sort it out.",
      unverified: "This account's number isn't confirmed. Create a new account with the same number, or message us on WhatsApp.",
      wrong: "Wrong number or password.", badCode: "Wrong code. Check it and try again.", expired: "The code has expired. Ask for a new one.",
      many: "Too many tries. Wait a little and try again.", quota: "We can't send texts right now. Try again a bit later.",
      net: "No internet connection. Try again.", popup: "Your browser blocked the Google window. Allow pop-ups and try again.",
      captcha: "The security check failed. Refresh the page and try again.",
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
  function intl(p) { return "+20" + p.slice(1); }
  function phoneEmail(p) { return "20" + p.slice(1) + PHONE_DOMAIN; }
  function localFromIntl(n) { n = String(n || ""); return n.indexOf("+20") === 0 ? "0" + n.slice(3) : ""; }
  function phoneFromEmail(e) {
    e = String(e || "");
    if (e.slice(-PHONE_DOMAIN.length) !== PHONE_DOMAIN) return "";
    return "0" + e.slice(0, -PHONE_DOMAIN.length).slice(2);
  }
  function has(u, id) { return !!(u && u.providerData && u.providerData.some(function (p) { return p && p.providerId === id; })); }
  function lastOrder() { try { return JSON.parse(localStorage.getItem("volk_last_order") || "null"); } catch (e) { return null; } }
  function $(id) { return document.getElementById(id); }

  var GICON = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ac-g"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z"/></svg>';

  function field(id, label, attrs, hint, val) {
    return '<div class="ac-f"><label class="label" for="' + id + '">' + label + '</label><input id="' + id + '" class="field" ' + attrs +
      (val ? ' value="' + esc(val) + '"' : "") + '>' +
      (hint ? '<p class="ac-hint">' + hint + '</p>' : "") + '<p class="ac-err" id="' + id + '-e" aria-live="polite"></p></div>';
  }

  /* ---------- state ----------
     mode:  "in" sign in | "up" new account | "forgot"
     stage: "form" | "code" (waiting for the SMS code) */
  var mode = "in", stage = "form";
  var pending = null;   /* { phone, name, pass, conf, sentAt } while a code is on its way */
  var flow = false;     /* true while a multi-step sign-in runs, so the page doesn't jump */
  var auth = null, verifier = null, timer = null, notice = "";

  /* ---------- signed-out views ---------- */
  function renderForms(msg) {
    clearInterval(timer);
    var dis = READY ? "" : " disabled";
    var h = '<h1 class="display">' + (mode === "forgot" ? T.forgotTitle : T.title) + '</h1>' +
      '<p class="vk-lead">' + (mode === "forgot" ? T.forgotLead : T.lead) + '</p>' +
      (READY ? "" : '<p class="ac-off" role="status">' + T.off + '</p>') + '<div class="ac-box">';

    if (stage === "code" && pending) {
      h += '<form id="ac-form" novalidate><p class="ac-codelead">' + esc(T.codeLead(pending.phone)) + '</p>' +
        field("ac-code", T.code, 'name="code" inputmode="numeric" autocomplete="one-time-code" dir="ltr" maxlength="6"') +
        '<p class="ac-err ac-main" id="ac-msg" role="alert">' + (msg ? esc(msg) : "") + '</p>' +
        '<button type="submit" id="ac-send" class="btn btn-solid w-full">' + T.confirm + '</button>' +
        '<div class="ac-links"><button type="button" id="ac-resend" class="link-draw" disabled></button>' +
        '<button type="button" id="ac-change" class="link-draw">' + T.changeNo + '</button></div></form>';
    } else if (mode === "forgot") {
      h += '<form id="ac-form" novalidate>' +
        field("ac-phone", T.phone, 'name="phone" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="01xxxxxxxxx"' + dis, "", pending && pending.phone) +
        field("ac-pass", T.newPass, 'name="password" type="password" dir="ltr" autocomplete="new-password"' + dis, T.passHint) +
        field("ac-pass2", T.newPass2, 'name="password2" type="password" dir="ltr" autocomplete="new-password"' + dis) +
        '<p class="ac-err ac-main" id="ac-msg" role="alert">' + (msg ? esc(msg) : "") + '</p>' +
        '<button type="submit" id="ac-send" class="btn btn-solid w-full"' + dis + '>' + T.sendCode + '</button>' +
        '<div class="ac-links"><button type="button" id="ac-back" class="link-draw">' + T.back + '</button></div></form>';
    } else {
      h += '<button type="button" id="ac-google" class="btn btn-ghost ac-google"' + dis + '>' + GICON + '<span>' + T.google + '</span></button>' +
        '<p class="ac-or"><span>' + T.or + '</span></p>' +
        '<div class="ac-tabs" role="tablist">' +
        '<button type="button" role="tab" id="ac-t-in" aria-selected="' + (mode === "in") + '">' + T.tabIn + '</button>' +
        '<button type="button" role="tab" id="ac-t-up" aria-selected="' + (mode === "up") + '">' + T.tabUp + '</button></div>' +
        '<form id="ac-form" novalidate>' +
        (mode === "up" ? field("ac-name", T.name, 'name="name" autocomplete="name"' + dis, "", pending && pending.name) : "") +
        field("ac-phone", T.phone, 'name="phone" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="01xxxxxxxxx"' + dis, mode === "up" ? T.phoneHint : "", pending && pending.phone) +
        field("ac-pass", T.pass, 'name="password" type="password" dir="ltr" autocomplete="' + (mode === "up" ? "new-password" : "current-password") + '"' + dis, mode === "up" ? T.passHint : "") +
        (mode === "up" ? field("ac-pass2", T.pass2, 'name="password2" type="password" dir="ltr" autocomplete="new-password"' + dis) : "") +
        '<p class="ac-err ac-main" id="ac-msg" role="alert">' + (msg ? esc(msg) : "") + '</p>' +
        '<button type="submit" id="ac-send" class="btn btn-solid w-full"' + dis + '>' + (mode === "up" ? T.sendCode : T.doIn) + '</button>' +
        (mode === "in" ? '<div class="ac-links"><button type="button" id="ac-forgot" class="link-draw"' + dis + '>' + T.forgotLink + '</button></div>' : "") +
        '</form>';
    }
    h += '</div>' + ordersHtml();
    root.innerHTML = h;

    if ($("ac-t-in")) $("ac-t-in").onclick = function () { if (mode !== "in") { mode = "in"; pending = null; renderForms(); } };
    if ($("ac-t-up")) $("ac-t-up").onclick = function () { if (mode !== "up") { mode = "up"; pending = null; renderForms(); } };
    if (!READY) return;
    if ($("ac-google")) $("ac-google").onclick = google;
    if ($("ac-forgot")) $("ac-forgot").onclick = function () { var p = cleanPhone($("ac-phone").value); mode = "forgot"; pending = p ? { phone: p } : null; renderForms(); };
    if ($("ac-back")) $("ac-back").onclick = function () { mode = "in"; pending = null; renderForms(); };
    if ($("ac-change")) $("ac-change").onclick = function () { stage = "form"; renderForms(); };
    if ($("ac-resend")) { $("ac-resend").onclick = resend; countdown(); }
    $("ac-form").onsubmit = stage === "code" ? confirmCode : (mode === "in" ? signIn : startCode);
    if (stage === "code" && $("ac-code")) $("ac-code").focus();
  }

  function countdown() {
    clearInterval(timer);
    var b = $("ac-resend"), left = RESEND_SEC - Math.floor((Date.now() - ((pending && pending.sentAt) || 0)) / 1000);
    function tick() {
      if (!b || !b.isConnected) return clearInterval(timer);
      if (left > 0) { b.disabled = true; b.textContent = T.resendIn(left); left--; }
      else { b.disabled = false; b.textContent = T.resend; clearInterval(timer); }
    }
    tick(); timer = setInterval(tick, 1000);
  }

  function ordersHtml() {
    var o = lastOrder(), body;
    if (o && o.no) {
      body = '<div class="ac-order"><p class="ac-o-h">' + T.lastOrder + '</p>' +
        '<dl><div><dt>' + T.ordNo + '</dt><dd dir="ltr" class="num">' + esc(o.no) + '</dd></div>' +
        (o.at ? '<div><dt>' + T.date + '</dt><dd class="num">' + esc(new Date(o.at).toLocaleDateString(ar ? "ar-EG" : "en-GB", { day: "numeric", month: "long", year: "numeric" })) + '</dd></div>' : "") +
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
    clearInterval(timer);
    var phone = localFromIntl(u.phoneNumber) || phoneFromEmail(u.email);
    var name = u.displayName || phone || (u.email || "").split("@")[0];
    var via = has(u, "google.com") && !phone ? T.via.google : T.via.phone;
    root.innerHTML =
      '<div class="ac-top"><h1 class="display">' + T.hi + esc(name) + '</h1>' +
      '<button type="button" id="ac-out" class="link-draw ac-outbtn">' + T.out + '</button></div>' +
      '<p class="vk-lead">' + via + ' · <span dir="ltr" class="num">' + esc(phone || u.email || "") + '</span></p>' +
      (notice ? '<p class="ac-ok" role="status">' + esc(notice) + '</p>' : "") + ordersHtml();
    notice = "";
    $("ac-out").onclick = function () { mode = "in"; stage = "form"; pending = null; auth.signOut(); };
  }

  /* ---------- errors ---------- */
  function errText(err) {
    var c = (err && err.code) || "";
    if (c === "auth/email-already-in-use" || c === "auth/credential-already-in-use") return T.e.taken;
    if (/wrong-password|user-not-found|invalid-credential|invalid-login-credentials|invalid-email/.test(c)) return T.e.wrong;
    if (c === "auth/weak-password") return T.e.pass;
    if (c === "auth/invalid-verification-code" || c === "auth/missing-verification-code") return T.e.badCode;
    if (c === "auth/code-expired" || c === "auth/session-expired") return T.e.expired;
    if (c === "auth/invalid-phone-number" || c === "auth/missing-phone-number") return T.e.phone;
    if (c === "auth/too-many-requests") return T.e.many;
    if (c === "auth/quota-exceeded") return T.e.quota;
    if (/captcha/.test(c)) return T.e.captcha;
    if (c === "auth/network-request-failed") return T.e.net;
    if (c === "auth/popup-blocked") return T.e.popup;
    if (/unauthorized-domain|operation-not-allowed|api-key|configuration-not-found|billing-not-enabled|admin-restricted/.test(c)) return T.e.setup;
    return T.e.other;
  }
  function setErr(id, text) {
    var p = $(id + "-e"), i = $(id);
    if (p) p.textContent = text || "";
    if (i) i.setAttribute("aria-invalid", text ? "true" : "false");
    return !text;
  }
  var label = "";
  function busy(on) {
    var b = $("ac-send"), g = $("ac-google");
    if (b) { if (on) { label = b.textContent; b.textContent = T.wait; } else if (label) b.textContent = label; b.disabled = on; }
    if (g) g.disabled = on;
  }
  function mainErr(t) { var m = $("ac-msg"); if (m) m.textContent = t || ""; }
  function firstBad() { var bad = root.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); }

  /* ---------- sheet: record the customer once, never the password ----------
     Sent on every sign-in, not only the first: the sheet script dedupes by
     uid, so a repeat is a no-op there, while a first send that failed
     (network hiccup, script busy) is recovered on the next sign-in
     instead of the customer's row being lost silently. */
  function toSheet(u, method, name, attempt) {
    if (!CFG.sheetUrl) return Promise.resolve();
    return u.getIdToken(true).then(function (tok) {
      return fetch(CFG.sheetUrl, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ type: "customer", idToken: tok, method: method, name: name || u.displayName || "", lang: ar ? "ar" : "en" })
      }).then(function (r) { if (!r.ok) throw new Error("sheet " + r.status); });
    }).catch(function () {
      if (!attempt) return new Promise(function (res) {
        setTimeout(function () { res(toSheet(u, method, name, 1)); }, 3000);
      });
    });
  }

  /* ---------- Google ---------- */
  function google() {
    mainErr("");
    var p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: "select_account" });
    busy(true);
    auth.signInWithPopup(p).then(function (r) {
      if (r && r.user) toSheet(r.user, "google");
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

  /* ---------- mobile + password ---------- */
  function signIn(e) {
    e.preventDefault(); mainErr("");
    var phone = cleanPhone($("ac-phone").value), pass = $("ac-pass").value, ok = true;
    ok = setErr("ac-phone", phone ? "" : T.e.phone) && ok;
    ok = setErr("ac-pass", pass ? "" : T.e.passIn) && ok;
    if (!ok) return firstBad();
    busy(true); flow = true;
    auth.signInWithEmailAndPassword(phoneEmail(phone), pass).then(function (r) {
      /* only accounts whose number was confirmed by SMS may sign in with a password */
      if (!r.user.phoneNumber) {
        return auth.signOut().then(function () { flow = false; busy(false); mainErr(T.e.unverified); });
      }
      flow = false; renderUser(r.user); toSheet(r.user, "phone");
    }).catch(function (err) { flow = false; busy(false); mainErr(errText(err)); });
  }

  /* ---------- SMS code: new account or new password ---------- */
  function getVerifier() {
    if (verifier) return verifier;
    var box = $("ac-rc");
    if (!box) { box = document.createElement("div"); box.id = "ac-rc"; document.body.appendChild(box); }
    verifier = new firebase.auth.RecaptchaVerifier(box, { size: "invisible" });
    return verifier;
  }
  function resetVerifier() { try { if (verifier) verifier.clear(); } catch (x) {} verifier = null; var b = $("ac-rc"); if (b) b.parentNode.removeChild(b); }

  function sendSms(p) {
    return auth.signInWithPhoneNumber(intl(p.phone), getVerifier()).then(function (conf) {
      p.conf = conf; p.sentAt = Date.now(); pending = p; stage = "code"; renderForms();
    }).catch(function (err) { resetVerifier(); throw err; });
  }

  function startCode(e) {
    e.preventDefault(); mainErr("");
    var up = mode === "up";
    var name = up ? $("ac-name").value.trim() : "";
    var phone = cleanPhone($("ac-phone").value), pass = $("ac-pass").value, ok = true;
    if (up) ok = setErr("ac-name", name.length >= 2 ? "" : T.e.name) && ok;
    ok = setErr("ac-phone", phone ? "" : T.e.phone) && ok;
    ok = setErr("ac-pass", pass.length >= 8 ? "" : T.e.pass) && ok;
    ok = setErr("ac-pass2", $("ac-pass2").value === pass ? "" : T.e.pass2) && ok;
    if (!ok) return firstBad();
    busy(true);
    sendSms({ phone: phone, name: name, pass: pass }).catch(function (err) { busy(false); mainErr(errText(err)); });
  }

  function resend() {
    if (!pending) return;
    mainErr("");
    $("ac-resend").disabled = true;
    sendSms(pending).catch(function (err) { mainErr(errText(err)); countdown(); });
  }

  function confirmCode(e) {
    e.preventDefault(); mainErr("");
    var code = digits($("ac-code").value);
    if (!setErr("ac-code", code.length === 6 ? "" : T.e.code)) return firstBad();
    var p = pending, up = mode === "up";
    busy(true); flow = true;
    p.conf.confirm(code).then(function (r) {
      var u = r.user, hasPass = has(u, "password");
      if (up && hasPass) {
        /* the number already has an account */
        return auth.signOut().then(function () {
          flow = false; mode = "in"; stage = "form"; pending = { phone: p.phone }; renderForms(T.e.exists);
        });
      }
      if (!up && !hasPass) {
        /* forgot password on a number with no account: remove the empty sign-in the code just made */
        return u.delete().catch(function () { return auth.signOut(); }).then(function () {
          flow = false; mode = "up"; stage = "form"; pending = { phone: p.phone }; renderForms(T.e.noAccount);
        });
      }
      var job = hasPass
        ? u.updatePassword(p.pass)
        : u.linkWithCredential(firebase.auth.EmailAuthProvider.credential(phoneEmail(p.phone), p.pass));
      return job.then(function () {
        return up ? u.updateProfile({ displayName: p.name }) : null;
      }).then(function () {
        flow = false; pending = null; stage = "form"; mode = "in";
        if (!up) notice = T.passChanged;
        renderUser(u);
        toSheet(u, "phone", p.name);
      }, function (err) {
        /* the password couldn't be set: leave the person signed out */
        var undo = up ? u.delete().catch(function () { return auth.signOut(); }) : auth.signOut();
        return undo.then(function () { flow = false; stage = "form"; renderForms(errText(err)); });
      });
    }).catch(function (err) {
      flow = false; busy(false); mainErr(errText(err));
    });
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
      if (r && r.user) toSheet(r.user, "google");
    }).catch(function (err) { if (err && err.code) mainErr(errText(err)); });
    auth.onAuthStateChanged(function (u) {
      if (flow) return;
      if (!u) { busy(false); if (stage !== "code") renderForms(); return; }
      /* a password account whose number was never confirmed is not let in */
      if (!u.phoneNumber && !has(u, "google.com")) { auth.signOut(); return; }
      renderUser(u);
    });
  }).catch(function () { mainErr(T.e.net); });
})();
