/**
 * "Share and earn" maths for one product. Pure functions: used by the admin calculator in the browser
 * and by the server before a program can be switched on. No number here is a default: every input is
 * typed by the owner, and a missing one keeps the program off.
 */

export type ProgramNumbers = {
  /** Selling price, from the product */
  price: number | null;
  unitCost: number | null;
  packaging: number | null;
  /** Shipping the brand pays on every order (0 if the customer pays it all) */
  shippingCost: number | null;
  /** Average share of orders returned or refused, in percent */
  returnRatePct: number | null;
  /** What one return costs the brand (two-way shipping, damage) */
  returnCost: number | null;
  /** Payment fee per order */
  paymentFee: number | null;
  /** Credit earned per completed order */
  creditPerOrder: number | null;
  /** Completed orders needed for the gift */
  ordersForGift: number | null;
  /** Who pays shipping on the gift */
  giftShippingPayer: "customer" | "brand";
  /** Brand's cost to ship the gift, needed only when the brand pays */
  giftShippingCost: number | null;
};

export type GlobalNumbers = {
  creditCap: number | null;
};

export type Calc = {
  missing: (keyof ProgramNumbers)[];
  net: number | null;
  returnLoss: number | null;
  giftCost: number | null;
  minOrders: number | null;
  margin: number | null;
  worstCase: number | null;
  /** Reasons the program can't be saved as "on". Empty = OK. */
  errors: string[];
  warnings: string[];
};

const REQUIRED: (keyof ProgramNumbers)[] = [
  "price",
  "unitCost",
  "packaging",
  "shippingCost",
  "returnRatePct",
  "returnCost",
  "paymentFee",
  "creditPerOrder",
  "ordersForGift",
];

export function calcProgram(p: ProgramNumbers, g: GlobalNumbers): Calc {
  const missing = REQUIRED.filter((k) => p[k] === null || p[k] === undefined || Number.isNaN(p[k] as number));
  if (p.giftShippingPayer === "brand" && (p.giftShippingCost === null || Number.isNaN(p.giftShippingCost))) missing.push("giftShippingCost");
  const out: Calc = { missing, net: null, returnLoss: null, giftCost: null, minOrders: null, margin: null, worstCase: null, errors: [], warnings: [] };
  if (missing.length) return out;

  const price = p.price!;
  const credit = p.creditPerOrder!;
  const n = p.ordersForGift!;
  // Rounded up: in the brand's favour.
  const returnLoss = Math.ceil((p.returnRatePct! / 100) * p.returnCost!);
  const net = price - p.unitCost! - p.packaging! - p.shippingCost! - returnLoss - p.paymentFee!;
  const giftCost = p.unitCost! + p.packaging! + p.shippingCost! + (p.giftShippingPayer === "brand" ? p.giftShippingCost! : 0);
  out.net = net;
  out.returnLoss = returnLoss;
  out.giftCost = giftCost;

  if (credit <= 0) out.errors.push("الرصيد لكل طلب لازم يكون أكبر من صفر.");
  if (n < 1) out.errors.push("عدد الطلبات للهدية لازم يكون ١ أو أكتر.");
  if (net <= credit) {
    out.errors.push("الرصيد لكل طلب لازم يكون أقل من صافي الطلب، وإلا كل طلب من لينك هيخسّر.");
    return out;
  }
  const minOrders = Math.ceil(giftCost / (net - credit));
  out.minOrders = minOrders;
  out.margin = n * (net - credit) - giftCost;
  // Worst case from the spec: every order was partly paid with the buyer's own credit, and one order came back.
  out.worstCase = n * (net - credit - credit) - p.returnCost! - giftCost;

  if (n < minOrders) out.errors.push(`عدد الطلبات للهدية لازم يكون ${minOrders} أو أكتر عشان الهدية تتغطى.`);
  if (credit * n > price) out.errors.push("الرصيد لكل طلب × عدد الطلبات لازم ميعدّيش سعر البيع.");
  if (g.creditCap !== null && credit * n > g.creditCap) out.errors.push("الرصيد لكل طلب × عدد الطلبات أكبر من سقف الرصيد.");
  if (out.worstCase < 0) out.warnings.push("في أسوأ حالة البرنامج بيخسر. راجع الأرقام.");
  return out;
}
