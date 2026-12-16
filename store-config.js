/* ==========================================================
   VOLK store settings. Edit this file only; the cart and checkout read from it.
   ========================================================== */

/* Store WhatsApp number that receives the orders.
   Write it in international form, digits only, no + and no spaces:
   01012345678  ->  "201012345678"
   While it still holds the X placeholder, orders are not sent to WhatsApp and the confirmation page says so. */
var STORE_WHATSAPP = "20XXXXXXXXXX";

/* Shipping price per governorate, in EGP. Starting figures: change the "fee" numbers as you like.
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
