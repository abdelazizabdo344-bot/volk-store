/* ==========================================================
   VOLK products. Every product page, card price, cart price and the
   quantity offer read from this file. Edit a product here and it changes everywhere.

   Fields:
   id        used in the link: product.html?p=<id>. Keep it lowercase, no spaces.
   cat       tees | hoodies | shirts   (the shop categories)
   mood      which "pick your mood" card it belongs to (see VOLK_MOODS below)
   name      English, lowercase. The colour is added after it: "core hoodie (black)".
   ar        the Arabic name, used under the English one and in descriptions.
   price     today's price of one piece, EGP.
   was       the old price if this piece is on a discount, else 0. (No store-wide discounts.)
   tiers     quantity offer: [[pieces, price of each piece], ...]. Leave [] for no offer.
   preorder  "" when the piece is ready. For a piece that is not ready yet write the
             date shipping starts, e.g. { ar: "١ فبراير", en: "1 February" }:
             the button becomes "Order now, ships from <date>" and the order goes through as usual.
   colors    key, English and Arabic name, swatch colour, photos (4 or 5, same background, same crop).
   sizes     [size, available?]
   fabric    first line of the description: fabric and weight in grams.
   model     the model's height, weight and the size they wear.
   ========================================================== */
var VOLK_EDITION = { ar: "الإصدار ٠١", en: "Edition 01" };

var VOLK_PRODUCTS = [
  {
    id: "core-hoodie", cat: "hoodies", mood: "night",
    name: "core hoodie", ar: "هودي أساسي",
    price: 1150, was: 1350,
    tiers: [[1, 1150], [2, 1050], [3, 990]],
    preorder: "",
    colors: [
      { key: "black", en: "black", ar: "أسود", hex: "#111111", photos: ["assets/a14.webp", "assets/a15.webp"] },
      { key: "grey", en: "grey", ar: "رمادي", hex: "#7a7a7a", photos: ["assets/a14.webp", "assets/a15.webp"] }
    ],
    sizes: [["S", true], ["M", true], ["L", true], ["XL", false]],
    fabric: { ar: "قطن [وزن الخامة] جرام", en: "[weight] gsm cotton" },
    model: { ar: "الموديل طوله ١٨٠ سم ووزنه [الوزن] كجم ولابس مقاس L", en: "Model is 180 cm, [weight] kg, wearing size L" },
    about: { ar: "منتج تجريبي للعرض بس، السعر والصور مش نهائيين.", en: "Sample product for display only; price and photos are not final." }
  },
  {
    id: "heavy-tee", cat: "tees", mood: "street",
    name: "heavy tee", ar: "تيشيرت تقيل",
    price: 450, was: 0, tiers: [], preorder: "",
    colors: [
      { key: "black", en: "black", ar: "أسود", hex: "#111111", photos: ["assets/a10.webp", "assets/a11.webp"] },
      { key: "white", en: "white", ar: "أبيض", hex: "#f2f2f2", photos: ["assets/a10.webp", "assets/a11.webp"] }
    ],
    sizes: [["S", true], ["M", true], ["L", true], ["XL", true]],
    fabric: { ar: "قطن [وزن الخامة] جرام", en: "[weight] gsm cotton" },
    model: { ar: "الموديل طوله [الطول] سم ووزنه [الوزن] كجم ولابس مقاس [المقاس]", en: "Model is [height] cm, [weight] kg, wearing size [size]" },
    about: { ar: "منتج تجريبي للعرض بس، السعر والصور مش نهائيين.", en: "Sample product for display only; price and photos are not final." }
  },
  {
    id: "boxy-tee", cat: "tees", mood: "calm",
    name: "boxy tee", ar: "تيشيرت بوكسي",
    price: 520, was: 0, tiers: [], preorder: "",
    colors: [
      { key: "black", en: "black", ar: "أسود", hex: "#111111", photos: ["assets/a12.webp", "assets/a13.webp"] }
    ],
    sizes: [["S", true], ["M", true], ["L", true], ["XL", true]],
    fabric: { ar: "قطن [وزن الخامة] جرام", en: "[weight] gsm cotton" },
    model: { ar: "الموديل طوله [الطول] سم ووزنه [الوزن] كجم ولابس مقاس [المقاس]", en: "Model is [height] cm, [weight] kg, wearing size [size]" },
    about: { ar: "منتج تجريبي للعرض بس، السعر والصور مش نهائيين.", en: "Sample product for display only; price and photos are not final." }
  },
  {
    id: "oxford-shirt", cat: "shirts", mood: "calm",
    name: "oxford shirt", ar: "قميص أكسفورد",
    price: 890, was: 0, tiers: [], preorder: "",
    colors: [
      { key: "white", en: "white", ar: "أبيض", hex: "#f2f2f2", photos: ["assets/a16.webp", "assets/a17.webp"] }
    ],
    sizes: [["S", true], ["M", true], ["L", true], ["XL", true]],
    fabric: { ar: "قطن أكسفورد [وزن الخامة] جرام", en: "[weight] gsm oxford cotton" },
    model: { ar: "الموديل طوله [الطول] سم ووزنه [الوزن] كجم ولابس مقاس [المقاس]", en: "Model is [height] cm, [weight] kg, wearing size [size]" },
    about: { ar: "منتج تجريبي للعرض بس، السعر والصور مش نهائيين.", en: "Sample product for display only; price and photos are not final." }
  }
];

/* Washing instructions, the same for every piece unless a product has its own "care". */
var VOLK_CARE = {
  ar: ["اغسله مقلوب على ٣٠ درجة", "متستخدمش مبيض", "اكويه مقلوب على حرارة متوسطة", "نشّفه في الضل، مش في المجفف"],
  en: ["Wash inside out at 30°C", "Do not bleach", "Iron inside out on medium heat", "Dry in the shade, not in a dryer"]
};

/* The "pick your mood" cards on the home page. Each leads to the pieces whose "mood" matches. */
var VOLK_MOODS = [
  { id: "night", image: "assets/cat-hoodies-model.webp", ar: { t: "سهرة", s: "لليالي اللي مش بتخلص بدري." }, en: { t: "late", s: "For the nights that don't end early." } },
  { id: "street", image: "assets/cat-tees.webp", ar: { t: "شارع", s: "تقيل، بسيط، وبيعيش معاك." }, en: { t: "street", s: "Heavy, plain, and built to last." } },
  { id: "calm", image: "assets/cat-hoodies-white.webp", ar: { t: "هادي", s: "خطوط نضيفة ليوم من غير دوشة." }, en: { t: "calm", s: "Clean lines for a quiet day." } }
];

/* Size guide, in cm, measured on the garment laid flat. SAMPLE numbers until the real ones are in. */
var VOLK_SIZE_GUIDE = {
  sample: true,
  rows: [
    /* size, shoulder, chest width, length, sleeve length, sleeve width, armhole */
    ["S", 46, 52, 69, 60, 20, 24],
    ["M", 48, 55, 71, 61, 21, 25],
    ["L", 50, 58, 73, 62, 22, 26],
    ["XL", 52, 61, 75, 63, 23, 27]
  ],
  weight: [
    /* size, from kg, to kg (rough guide) */
    ["S", 55, 65], ["M", 65, 75], ["L", 75, 85], ["XL", 85, 95]
  ]
};
