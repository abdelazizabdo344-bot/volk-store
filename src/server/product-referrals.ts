import "server-only";
import crypto from "node:crypto";
import { and, asc, desc, eq, inArray, lte, ne, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { calcProgram, type ProgramNumbers } from "@/lib/referral-math";
import { getSettings } from "./settings";

/**
 * "Share and earn": a customer takes a personal link for one product. Every order from that link that is
 * delivered, paid and past the return window (and approved by the owner in this first version) adds credit
 * that only counts toward that same product. Enough orders make the product a gift.
 */

const { referralLinks, referralPrograms, orders, creditLedger, products, customers } = schema;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Q = Tx | typeof db;
type OrderRow = typeof orders.$inferSelect;
export type ProgramRow = typeof referralPrograms.$inferSelect;

export const REF_COOKIE = "volk_r";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function programNumbers(p: ProgramRow | null | undefined, price: number | null): ProgramNumbers {
  return {
    price,
    unitCost: p?.unitCost ?? null,
    packaging: p?.packaging ?? null,
    shippingCost: p?.shippingCost ?? null,
    returnRatePct: p?.returnRatePct ?? null,
    returnCost: p?.returnCost ?? null,
    paymentFee: p?.paymentFee ?? null,
    creditPerOrder: p?.creditPerOrder ?? null,
    ordersForGift: p?.ordersForGift ?? null,
    giftShippingPayer: p?.giftShippingPayer === "brand" ? "brand" : "customer",
    giftShippingCost: p?.giftShippingCost ?? null,
  };
}

/** Is the program for this product live? Needs: switched on, every number filled, the maths OK, and the shared windows set. */
export async function getProgram(productId: number, q: Q = db) {
  const [row] = await q
    .select({ program: referralPrograms, price: products.price, status: products.status })
    .from(products)
    .leftJoin(referralPrograms, eq(referralPrograms.productId, products.id))
    .where(eq(products.id, productId));
  if (!row) return null;
  const g = (await getSettings()).productReferral;
  const calc = calcProgram(programNumbers(row.program, row.price), { creditCap: g.creditCap });
  const globalsOk = g.referralWindowDays !== null && g.referralWindowDays > 0 && g.returnWindowDays !== null && g.returnWindowDays >= 0;
  const live = !!row.program?.enabled && row.status === "active" && globalsOk && calc.missing.length === 0 && calc.errors.length === 0;
  return { program: row.program, price: row.price, calc, globalsOk, live, globals: g };
}

function newCode() {
  let s = "";
  for (const b of crypto.randomBytes(6)) s += ALPHABET[b % ALPHABET.length];
  return s;
}

/** The customer's link for this product, created the first time. */
export async function ensureLink(customerId: number, productId: number) {
  const found = await db.query.referralLinks.findFirst({ where: and(eq(referralLinks.customerId, customerId), eq(referralLinks.productId, productId)) });
  if (found) return found;
  for (let i = 0; i < 8; i++) {
    try {
      const [row] = await db.insert(referralLinks).values({ customerId, productId, code: newCode() }).onConflictDoNothing({ target: [referralLinks.customerId, referralLinks.productId] }).returning();
      if (row) return row;
      const again = await db.query.referralLinks.findFirst({ where: and(eq(referralLinks.customerId, customerId), eq(referralLinks.productId, productId)) });
      if (again) return again;
    } catch (e) {
      if (!(e instanceof Error && "code" in e && (e as { code?: string }).code === "23505")) throw e; // code clash: try another
    }
  }
  throw new Error("could_not_create_link");
}

export function normalizeLinkCode(raw: string | null | undefined) {
  return (raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);
}

/** Cookie value is CODE.timestamp, so the window can be checked when the order is placed. */
export function parseRefCookie(v: string | undefined | null) {
  if (!v) return null;
  const [code, at] = v.split(".");
  const ts = Number(at);
  if (!code || !Number.isFinite(ts)) return null;
  return { code: normalizeLinkCode(code), at: ts };
}

export async function recordClick(code: string, productId: number) {
  await db
    .update(referralLinks)
    .set({ clicks: sql`${referralLinks.clicks} + 1` })
    .where(and(eq(referralLinks.code, normalizeLinkCode(code)), eq(referralLinks.productId, productId), eq(referralLinks.status, "active")));
}

const addrKey = (area: string, address: string) => `${area} ${address}`.toLowerCase().replace(/[\s,.\-،]+/g, " ").trim();

/**
 * Which link (if any) an order counts for. Rules from the spec:
 * last link opened wins; only inside the window; only if that product is in the cart; never your own link;
 * one counted order per mobile number per link; same address with another number is flagged for review.
 */
export async function findAttribution(
  q: Q,
  ctx: { refCookie: string | null | undefined; productIds: number[]; customerId: number | null; phone: string; area: string; address: string },
) {
  const ref = parseRefCookie(ctx.refCookie);
  if (!ref) return null;
  const link = await q.query.referralLinks.findFirst({ where: eq(referralLinks.code, ref.code) });
  if (!link || link.status !== "active" || !ctx.productIds.includes(link.productId)) return null;
  const prog = await getProgram(link.productId, q);
  if (!prog?.live) return null;
  const windowMs = prog.globals.referralWindowDays! * 86_400_000;
  if (Date.now() - ref.at > windowMs || ref.at > Date.now() + 60_000) return null;
  const owner = await q.query.customers.findFirst({ where: eq(customers.id, link.customerId), columns: { id: true, phone: true } });
  if (!owner) return null;
  if (ctx.customerId === owner.id || ctx.phone === owner.phone) return null;
  const counted = await q
    .select({ phone: orders.phone, area: orders.area, address: orders.address })
    .from(orders)
    .where(and(eq(orders.referralLinkId, link.id), inArray(orders.referralState, ["pending", "credited"])));
  if (counted.some((o) => o.phone === ctx.phone)) return null;
  const flags: string[] = [];
  const key = addrKey(ctx.area, ctx.address);
  const ownerOrders = await q.select({ area: orders.area, address: orders.address }).from(orders).where(eq(orders.phone, owner.phone)).limit(20);
  if ([...counted, ...ownerOrders].some((o) => addrKey(o.area, o.address) === key)) flags.push("same_address");
  return { linkId: link.id, credit: prog.program!.creditPerOrder!, flags };
}

async function linkBalance(q: Q, linkId: number) {
  const [r] = await q.select({ b: sql<number>`coalesce(sum(${creditLedger.amount}), 0)::int` }).from(creditLedger).where(eq(creditLedger.referralLinkId, linkId));
  return r?.b ?? 0;
}

export type LinkBenefit = {
  linkId: number;
  productId: number;
  kind: "gift" | "credit";
  /** Taken off one unit of the product */
  amount: number;
  balance: number;
  giftShippingByBrand: boolean;
};

/**
 * What the signed-in buyer can use on their own product link at checkout: a gift (once progress reached the
 * target) or the credit they have so far, taken off one unit of that product only.
 */
export async function findLinkBenefit(customerId: number | null, cart: { productId: number; unitPrice: number }[], useLinkCredit: boolean, q: Q = db): Promise<{ offer: LinkBenefit | null; available: LinkBenefit[] }> {
  if (!customerId || cart.length === 0) return { offer: null, available: [] };
  const ids = [...new Set(cart.map((c) => c.productId))];
  const links = await q.select().from(referralLinks).where(and(eq(referralLinks.customerId, customerId), inArray(referralLinks.productId, ids)));
  const available: LinkBenefit[] = [];
  for (const l of links) {
    const prog = await getProgram(l.productId, q);
    if (!prog?.program || !prog.live) continue;
    const unit = Math.min(...cart.filter((c) => c.productId === l.productId).map((c) => c.unitPrice));
    const balance = await linkBalance(q, l.id);
    const n = prog.program.ordersForGift!;
    const giftOk = l.progress >= n && (prog.program.maxGifts === null || l.giftsTaken < prog.program.maxGifts);
    if (giftOk) available.push({ linkId: l.id, productId: l.productId, kind: "gift", amount: unit, balance, giftShippingByBrand: prog.program.giftShippingPayer === "brand" });
    else if (balance > 0) available.push({ linkId: l.id, productId: l.productId, kind: "credit", amount: Math.min(balance, unit), balance, giftShippingByBrand: false });
  }
  // A gift is always taken when reached; plain credit only when the buyer ticks the box.
  const offer = available.find((a) => a.kind === "gift") ?? (useLinkCredit ? available.find((a) => a.kind === "credit") ?? null : null);
  return { offer, available };
}

/** Inside the order transaction: lock the link, check again, and take the credit or the gift. */
export async function consumeLinkBenefit(tx: Tx, orderId: number, customerId: number, b: LinkBenefit) {
  const [l] = await tx.select().from(referralLinks).where(eq(referralLinks.id, b.linkId)).for("update");
  if (!l || l.customerId !== customerId) throw new Error("link_changed");
  const balance = await linkBalance(tx, l.id);
  const prog = await getProgram(l.productId, tx);
  if (!prog?.live) throw new Error("link_changed");
  if (b.kind === "gift") {
    const n = prog.program!.ordersForGift!;
    if (l.progress < n || (prog.program!.maxGifts !== null && l.giftsTaken >= prog.program!.maxGifts)) throw new Error("link_changed");
    // The credit collected on the way turns into the gift, so it isn't paid twice.
    if (balance !== 0) await tx.insert(creditLedger).values({ customerId, amount: -balance, reason: "gift_redeem", orderId, productId: l.productId, referralLinkId: l.id });
    await tx.update(referralLinks).set({ progress: 0, giftsTaken: sql`${referralLinks.giftsTaken} + 1` }).where(eq(referralLinks.id, l.id));
    return { progressUsed: l.progress };
  }
  if (balance < b.amount) throw new Error("link_changed");
  await tx.insert(creditLedger).values({ customerId, amount: -b.amount, reason: "link_spend", orderId, productId: l.productId, referralLinkId: l.id });
  await tx.update(referralLinks).set({ progress: 0 }).where(eq(referralLinks.id, l.id));
  return { progressUsed: l.progress };
}

/** Undo what this order took from the buyer's own link. `afterDelivery`: a returned gift doesn't give the progress back. */
async function undoLinkBenefit(tx: Tx, o: OrderRow, afterDelivery: boolean) {
  if (!o.linkSpendLinkId || !o.customerId) return;
  const [l] = await tx.select().from(referralLinks).where(eq(referralLinks.id, o.linkSpendLinkId)).for("update");
  if (!l) return;
  if (o.isGift) {
    if (afterDelivery) {
      // Spec: a returned gift isn't counted toward the gift limit, but the progress doesn't come back.
      await tx.update(referralLinks).set({ giftsTaken: sql`greatest(${referralLinks.giftsTaken} - 1, 0)` }).where(eq(referralLinks.id, l.id));
      return;
    }
    const redeemed = await tx.select({ a: creditLedger.amount }).from(creditLedger).where(and(eq(creditLedger.orderId, o.id), eq(creditLedger.reason, "gift_redeem"), eq(creditLedger.referralLinkId, l.id)));
    const back = -redeemed.reduce((s, r) => s + r.a, 0);
    if (back !== 0) await tx.insert(creditLedger).values({ customerId: o.customerId, amount: back, reason: "gift_restore", orderId: o.id, productId: l.productId, referralLinkId: l.id });
    await tx.update(referralLinks).set({ progress: sql`${referralLinks.progress} + ${o.linkProgressUsed}`, giftsTaken: sql`greatest(${referralLinks.giftsTaken} - 1, 0)` }).where(eq(referralLinks.id, l.id));
    return;
  }
  if (o.linkCreditUsed > 0) {
    await tx.insert(creditLedger).values({ customerId: o.customerId, amount: o.linkCreditUsed, reason: "link_spend_refund", orderId: o.id, productId: l.productId, referralLinkId: l.id });
    await tx.update(referralLinks).set({ progress: sql`${referralLinks.progress} + ${o.linkProgressUsed}` }).where(eq(referralLinks.id, l.id));
  }
}

/** The order no longer counts for the link it came from. Credit already given is taken back (the balance may go below zero). */
async function voidAttribution(tx: Tx, o: OrderRow) {
  if (!o.referralLinkId || !o.referralState) return {};
  if (o.referralState === "credited") {
    const [l] = await tx.select().from(referralLinks).where(eq(referralLinks.id, o.referralLinkId)).for("update");
    if (l) {
      const given = await tx.select({ a: creditLedger.amount }).from(creditLedger).where(and(eq(creditLedger.orderId, o.id), eq(creditLedger.reason, "link_reward"), eq(creditLedger.referralLinkId, l.id)));
      const amount = given.reduce((s, r) => s + r.a, 0);
      if (amount) await tx.insert(creditLedger).values({ customerId: l.customerId, amount: -amount, reason: "link_reversal", orderId: o.id, productId: l.productId, referralLinkId: l.id });
      await tx.update(referralLinks).set({ progress: sql`greatest(${referralLinks.progress} - 1, 0)` }).where(eq(referralLinks.id, l.id));
    }
  }
  return o.referralState === "pending" || o.referralState === "credited" ? { referralState: "void" as const } : {};
}

/** Called from updateOrderStatus inside its transaction. */
export async function onStatusChangeForLinks(tx: Tx, o: OrderRow, next: OrderRow["status"]) {
  const patch: Partial<typeof orders.$inferInsert> = {};
  if (next === "delivered" && !o.deliveredAt) patch.deliveredAt = new Date();
  if (next === "cancelled") {
    Object.assign(patch, await voidAttribution(tx, o));
    await undoLinkBenefit(tx, o, false);
  }
  return patch;
}

/** Owner marks a delivered order as returned. It stops counting and credit spent on it comes back. */
export async function markReturned(orderId: number) {
  return db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o) throw new Error("not_found");
    if (o.returnedAt) return o;
    if (o.status !== "delivered") throw new Error("not_delivered");
    const patch = await voidAttribution(tx, o);
    await undoLinkBenefit(tx, o, true);
    const [u] = await tx.update(orders).set({ ...patch, returnedAt: new Date(), updatedAt: new Date() }).where(eq(orders.id, orderId)).returning();
    return u;
  });
}

/** Orders that are delivered, paid, not returned and past the return window: waiting for the owner's OK. */
export async function getReviewQueue() {
  const g = (await getSettings()).productReferral;
  if (g.returnWindowDays === null) return [];
  const cutoff = new Date(Date.now() - g.returnWindowDays * 86_400_000);
  return db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      buyer: orders.fullName,
      buyerPhone: orders.phone,
      area: orders.area,
      deliveredAt: orders.deliveredAt,
      credit: orders.referralCredit,
      flags: orders.referralFlags,
      ownerName: customers.name,
      ownerPhone: customers.phone,
      productName: products.nameAr,
      linkId: referralLinks.id,
      progress: referralLinks.progress,
    })
    .from(orders)
    .innerJoin(referralLinks, eq(referralLinks.id, orders.referralLinkId))
    .innerJoin(customers, eq(customers.id, referralLinks.customerId))
    .innerJoin(products, eq(products.id, referralLinks.productId))
    .where(
      and(
        eq(orders.referralState, "pending"),
        eq(orders.status, "delivered"),
        eq(orders.paymentStatus, "paid"),
        sql`${orders.returnedAt} is null`,
        lte(orders.deliveredAt, cutoff),
      ),
    )
    .orderBy(asc(orders.deliveredAt));
}

/** Orders still on their way to counting (for the owner's overview). */
export async function getPendingAttributions() {
  return db
    .select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status, paymentStatus: orders.paymentStatus, deliveredAt: orders.deliveredAt, ownerName: customers.name, flags: orders.referralFlags })
    .from(orders)
    .innerJoin(referralLinks, eq(referralLinks.id, orders.referralLinkId))
    .innerJoin(customers, eq(customers.id, referralLinks.customerId))
    .where(eq(orders.referralState, "pending"))
    .orderBy(desc(orders.createdAt))
    .limit(50);
}

/** Owner approves: the link's owner gets the credit and one step of progress. */
export async function approveAttribution(orderId: number, actor: string) {
  return db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o || o.referralState !== "pending" || !o.referralLinkId) throw new Error("not_pending");
    if (o.status !== "delivered" || o.paymentStatus !== "paid" || o.returnedAt) throw new Error("not_eligible");
    const g = (await getSettings()).productReferral;
    if (g.returnWindowDays === null || !o.deliveredAt || Date.now() - o.deliveredAt.getTime() < g.returnWindowDays * 86_400_000) throw new Error("not_eligible");
    const [l] = await tx.select().from(referralLinks).where(eq(referralLinks.id, o.referralLinkId)).for("update");
    if (!l) throw new Error("not_pending");
    let amount = o.referralCredit;
    if (g.creditCap !== null) amount = Math.max(0, Math.min(amount, g.creditCap - (await linkBalance(tx, l.id))));
    if (amount > 0) await tx.insert(creditLedger).values({ customerId: l.customerId, amount, reason: "link_reward", orderId: o.id, productId: l.productId, referralLinkId: l.id, note: actor });
    await tx.update(referralLinks).set({ progress: sql`${referralLinks.progress} + 1` }).where(eq(referralLinks.id, l.id));
    await tx.update(orders).set({ referralState: "credited", referralRewardedAt: new Date() }).where(eq(orders.id, o.id));
    return { amount };
  });
}

export async function rejectAttribution(orderId: number) {
  const res = await db.update(orders).set({ referralState: "rejected" }).where(and(eq(orders.id, orderId), eq(orders.referralState, "pending"))).returning({ id: orders.id });
  if (!res.length) throw new Error("not_pending");
}

export async function setLinkStatus(linkId: number, status: "active" | "paused") {
  await db.update(referralLinks).set({ status }).where(eq(referralLinks.id, linkId));
}

/** Everything "My links" shows for a customer. */
export async function getMyLinks(customerId: number) {
  const links = await db
    .select({ link: referralLinks, product: { id: products.id, slug: products.slug, nameAr: products.nameAr, nameEn: products.nameEn, price: products.price } })
    .from(referralLinks)
    .innerJoin(products, eq(products.id, referralLinks.productId))
    .where(eq(referralLinks.customerId, customerId))
    .orderBy(desc(referralLinks.createdAt));
  return Promise.all(
    links.map(async ({ link, product }) => {
      const [prog, balance, onTheWay] = await Promise.all([
        getProgram(product.id),
        linkBalance(db, link.id),
        db
          .select({ n: sql<number>`count(*)::int` })
          .from(orders)
          .where(and(eq(orders.referralLinkId, link.id), eq(orders.referralState, "pending"), ne(orders.status, "cancelled"), sql`${orders.returnedAt} is null`)),
      ]);
      const p = prog?.program;
      return {
        link,
        product,
        live: !!prog?.live,
        balance,
        onTheWay: onTheWay[0]?.n ?? 0,
        ordersForGift: p?.ordersForGift ?? null,
        creditPerOrder: p?.creditPerOrder ?? null,
        giftShippingByBrand: p?.giftShippingPayer === "brand",
        giftsLeft: p?.maxGifts === null || p?.maxGifts === undefined ? null : Math.max(0, p.maxGifts - link.giftsTaken),
        returnWindowDays: prog?.globals.returnWindowDays ?? null,
        withdrawals: await db.select().from(schema.withdrawals).where(eq(schema.withdrawals.referralLinkId, link.id)).orderBy(desc(schema.withdrawals.createdAt)).limit(5),
      };
    }),
  );
}

/* ---------- cash-out (wallet / InstaPay), only when the owner allows it ---------- */

export type WithdrawError = "off" | "no_balance" | "below_min" | "pending_exists" | "bad_account" | "not_yours";

/** Wallet = Egyptian mobile. InstaPay = an address like name@instapay, or the mobile linked to it. */
export function cleanPayoutAccount(method: string, raw: string): string | null {
  const v = raw.trim().toLowerCase().replace(/\s+/g, "");
  const mobile = v.replace(/^\+?20/, "0");
  const isMobile = /^01[0125]\d{8}$/.test(mobile);
  if (method === "wallet") return isMobile ? mobile : null;
  if (method === "instapay") return isMobile ? mobile : /^[a-z0-9._-]{2,40}@instapay$/.test(v) ? v : null;
  return null;
}

/**
 * Cash out the whole credit on one link. Like spending it, this starts the count again, so credit and gift
 * are never both paid. The money is sent by the owner by hand; until then the request is "pending".
 */
export async function requestWithdrawal(customerId: number, linkId: number, method: string, rawAccount: string): Promise<{ ok: true; amount: number } | { ok: false; error: WithdrawError }> {
  const g = (await getSettings()).productReferral;
  if (!g.creditCashable) return { ok: false, error: "off" };
  const account = cleanPayoutAccount(method, rawAccount);
  if (!account) return { ok: false, error: "bad_account" };
  return db.transaction(async (tx) => {
    const [l] = await tx.select().from(referralLinks).where(eq(referralLinks.id, linkId)).for("update");
    if (!l || l.customerId !== customerId) return { ok: false as const, error: "not_yours" as const };
    const [open] = await tx.select({ id: schema.withdrawals.id }).from(schema.withdrawals).where(and(eq(schema.withdrawals.referralLinkId, l.id), eq(schema.withdrawals.status, "pending")));
    if (open) return { ok: false as const, error: "pending_exists" as const };
    const balance = await linkBalance(tx, l.id);
    if (balance <= 0) return { ok: false as const, error: "no_balance" as const };
    if (g.minWithdrawal !== null && balance < g.minWithdrawal) return { ok: false as const, error: "below_min" as const };
    const [w] = await tx.insert(schema.withdrawals).values({ customerId, referralLinkId: l.id, amount: balance, method, account, progressUsed: l.progress }).returning();
    await tx.insert(creditLedger).values({ customerId, amount: -balance, reason: "withdrawal", productId: l.productId, referralLinkId: l.id, note: `#${w.id}` });
    await tx.update(referralLinks).set({ progress: 0 }).where(eq(referralLinks.id, l.id));
    return { ok: true as const, amount: balance };
  });
}

export async function markWithdrawalPaid(id: number, reference: string | null, actor: string) {
  const res = await db
    .update(schema.withdrawals)
    .set({ status: "paid", reference, note: actor, decidedAt: new Date() })
    .where(and(eq(schema.withdrawals.id, id), eq(schema.withdrawals.status, "pending")))
    .returning({ id: schema.withdrawals.id });
  if (!res.length) throw new Error("not_pending");
}

/** Rejected: the credit and the count go back to the link. */
export async function rejectWithdrawal(id: number, actor: string) {
  await db.transaction(async (tx) => {
    const [w] = await tx.select().from(schema.withdrawals).where(eq(schema.withdrawals.id, id)).for("update");
    if (!w || w.status !== "pending") throw new Error("not_pending");
    await tx.update(schema.withdrawals).set({ status: "rejected", note: actor, decidedAt: new Date() }).where(eq(schema.withdrawals.id, id));
    if (w.referralLinkId) {
      const [l] = await tx.select().from(referralLinks).where(eq(referralLinks.id, w.referralLinkId)).for("update");
      if (l) {
        await tx.insert(creditLedger).values({ customerId: w.customerId, amount: w.amount, reason: "withdrawal_refund", productId: l.productId, referralLinkId: l.id, note: `#${w.id}` });
        await tx.update(referralLinks).set({ progress: sql`${referralLinks.progress} + ${w.progressUsed}` }).where(eq(referralLinks.id, l.id));
      }
    }
  });
}

export async function getWithdrawals(status: "pending" | "all" = "pending") {
  const q = db
    .select({ w: schema.withdrawals, name: customers.name, phone: customers.phone, product: products.nameAr })
    .from(schema.withdrawals)
    .innerJoin(customers, eq(customers.id, schema.withdrawals.customerId))
    .leftJoin(referralLinks, eq(referralLinks.id, schema.withdrawals.referralLinkId))
    .leftJoin(products, eq(products.id, referralLinks.productId));
  return (status === "pending" ? q.where(eq(schema.withdrawals.status, "pending")) : q).orderBy(desc(schema.withdrawals.createdAt)).limit(100);
}
