/* ==========================================================
   VOLK store settings. Edit this file only; the whole site reads from it
   (top bar, product pages, cart, checkout, shipping page, footer, WhatsApp button).
   ========================================================== */

/* Store WhatsApp number that receives the orders, international form, digits only:
   01508295252  ->  "201508295252" */
var STORE_WHATSAPP = "201508295252";

/* Contact details shown in the footer and on the contact page.
   Leave a value empty ("") and the site hides that line. */
var STORE_EMAIL = "";            /* e.g. "hello@volk.eg" */
var STORE_INSTAGRAM = "";        /* the handle without @, e.g. "volk.eg" */
var STORE_REPLY_HOURS = { ar: "", en: "" };   /* e.g. { ar: "كل يوم من ١٢ الضهر لـ ١٠ بالليل", en: "Every day, 12 pm to 10 pm" } */

/* The two promises in the moving top bar. Change a number here and it changes on every page. */
var FREE_SHIPPING_MIN = 1500;   /* free shipping when the products total reaches this (EGP) */
var RETURN_DAYS = 14;           /* days to ask for a return or exchange */
var DELIVERY_DAYS = { from: 3, to: 5 };   /* working days */

/* Orders not confirmed with the customer within this many hours are cancelled. */
var CONFIRM_HOURS = 48;

/* Shipping price per governorate, in EGP. TEMPORARY figures until the real prices are set:
   change the "fee" numbers as you like. The product page shows the lowest one ("from 60 EGP").
   "id" is used inside the code only; keep it as it is. */
var SHIPPING_BY_GOVERNORATE = [
  { id: "cairo",        ar: "القاهرة",        en: "Cairo",          fee: 60 },
  { id: "giza",         ar: "الجيزة",         en: "Giza",           fee: 60 },
  { id: "qalyubia",     ar: "القليوبية",      en: "Qalyubia",       fee: 65 },
  { id: "alexandria",   ar: "الإسكندرية",     en: "Alexandria",     fee: 80 },
  { id: "beheira",      ar: "البحيرة",        en: "Beheira",        fee: 80 },
  { id: "matrouh",      ar: "مطروح",          en: "Matrouh",        fee: 120 },
  { id: "dakahlia",     ar: "الدقهلية",       en: "Dakahlia",       fee: 75 },
  { id: "sharqia",      ar: "الشرقية",        en: "Sharqia",        fee: 75 },
  { id: "gharbia",      ar: "الغربية",        en: "Gharbia",        fee: 75 },
  { id: "monufia",      ar: "المنوفية",       en: "Monufia",        fee: 75 },
  { id: "kafr-elsheikh",ar: "كفر الشيخ",      en: "Kafr El Sheikh", fee: 80 },
  { id: "damietta",     ar: "دمياط",          en: "Damietta",       fee: 80 },
  { id: "port-said",    ar: "بورسعيد",        en: "Port Said",      fee: 80 },
  { id: "ismailia",     ar: "الإسماعيلية",    en: "Ismailia",       fee: 80 },
  { id: "suez",         ar: "السويس",         en: "Suez",           fee: 80 },
  { id: "faiyum",       ar: "الفيوم",         en: "Faiyum",         fee: 85 },
  { id: "beni-suef",    ar: "بني سويف",       en: "Beni Suef",      fee: 85 },
  { id: "minya",        ar: "المنيا",         en: "Minya",          fee: 90 },
  { id: "asyut",        ar: "أسيوط",          en: "Asyut",          fee: 95 },
  { id: "sohag",        ar: "سوهاج",          en: "Sohag",          fee: 95 },
  { id: "qena",         ar: "قنا",            en: "Qena",           fee: 100 },
  { id: "luxor",        ar: "الأقصر",         en: "Luxor",          fee: 100 },
  { id: "aswan",        ar: "أسوان",          en: "Aswan",          fee: 110 },
  { id: "red-sea",      ar: "البحر الأحمر",   en: "Red Sea",        fee: 120 },
  { id: "new-valley",   ar: "الوادي الجديد",  en: "New Valley",     fee: 130 },
  { id: "north-sinai",  ar: "شمال سيناء",     en: "North Sinai",    fee: 130 },
  { id: "south-sinai",  ar: "جنوب سيناء",     en: "South Sinai",    fee: 130 }
];

/* Customer sign-in (account page): Google, or mobile number + password. New mobile accounts and
   "forgot password" are confirmed with a code sent by SMS (Firebase Phone Auth, paid per SMS).
   Filled in once the Firebase project exists.
   firebase: the "firebaseConfig" values from Firebase > Project settings > Your apps > Web app.
             These values are public by design (every Firebase website shows them); they are not passwords.
   sheetUrl: the /exec link of the "VOLK customers" Apps Script, so each new sign-up is added to the sheet
             (name, mobile or email, how they signed up, time). Passwords never go to the sheet.
   While apiKey is empty, the account page shows the sign-in forms switched off. */
var VOLK_AUTH = {
  firebase: {
    apiKey: "AIzaSyBgYIBDJ4LznC9Jh266hY_c3PuhBkswHog",
    authDomain: "volk-store.firebaseapp.com",
    projectId: "volk-store",
    storageBucket: "volk-store.firebasestorage.app",
    messagingSenderId: "714619996842",
    appId: "1:714619996842:web:0acb1b566a5a23d98e9ed3"
  },
  sheetUrl: "https://script.google.com/macros/s/AKfycbwtm7HWQcLrQHqUmYlIaazZBGCswIeBo-5lwnXOwMa-emYTtP1sACnLw9WYfuxgvcoO/exec"
};
