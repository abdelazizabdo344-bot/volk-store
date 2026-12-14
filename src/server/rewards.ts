import "server-only";
import { and, desc, eq, isNull, ne, sql, count } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSettings } from "./settings";

const { customers, discountCodes, orders, creditLedger } = schema;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Upper-case, strip spaces. Codes are matched case-insensitively. */
export function normalizeCode(raw: string | null | undefined) {
  return (raw ?? "").toUpperCase().replace(/\s+/g, "").slice(0, 32);
}

export type CodeError =
  | "code_invalid"
  | "code_expired"
  | "code_used_up"
  | "code_min_subtotal"
  | "code_already_used"
  | "referral_off"
  | "referral_not_first_order"
  | "referral_own_code";

export type AppliedCode =
  | { kind: "discount"; code: string; discountCodeId: number; amount: number; oncePerCustomer: boolean }
  | { kind: "referral"; code: string; referrerId: number; amount: number; reward: number };

/**
 * Turn a typed code into a discount on `subtotal`.
 * `phone` is only known once the customer typed it; first-order and once-per-customer checks
 * are skipped without it and run again when the order is placed.
 */
export async function resolveCode(
  rawCode: string,
  ctx: { subtotal: number; phone?: string | null; customerId?: number | null },
): Promise<{ ok: true; applied: AppliedCode } | { ok: false; error: CodeError; minSubtotal?: number }> {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, error: "code_invalid" };

  const dc = await db.query.discountCodes.findFirst({ where: eq(discountCodes.code, code) });
  if (dc) {
    const now = new Date();
    if (!dc.active) return { ok: false, error: "code_invalid" };
    if ((dc.startsAt && dc.startsAt > now) || (dc.endsAt && dc.endsAt < now)) return { ok: false, error: "code_expired" };
    if (dc.maxUses !== null && dc.usedCount >= dc.maxUses) return { ok: false, error: "code_used_up" };
    if (dc.minSubtotal && ctx.subtotal < dc.minSubtotal) return { ok: false, error: "code_min_subtotal", minSubtotal: dc.minSubtotal };
    if (dc.oncePerCustomer && ctx.phone) {
      const [r] = await db
        .select({ n: count() })
        .from(orders)
        .where(and(eq(orders.discountCodeId, dc.id), eq(orders.phone, ctx.phone), ne(orders.status, "cancelled")));
      if ((r?.n ?? 0) > 0) return { ok: false, error: "code_already_used" };
    }
    const amount = dc.kind === "percent" ? Math.floor((ctx.subtotal * dc.value) / 100) : dc.value;
    return { ok: true, applied: { kind: "discount", code, discountCodeId: dc.id, amount: Math.min(amount, ctx.subtotal), oncePerCustomer: dc.oncePerCustomer } };
  }

  // Old account-wide referral codes (VK…) were replaced by product links and no longer give a discount.
  return { ok: false, error: "code_invalid" };
}

/** Run inside the order transaction, after the order row exists. Throws a code string if something changed meanwhile. */
export async function consumeRewards(
  tx: Tx,
  o: { id: number; phone: string; customerId: number | null },
  applied: AppliedCode | null,
  creditUsed: number,
) {
  if (applied?.kind === "discount") {
    const res = await tx
      .update(discountCodes)
      .set({ usedCount: sql`${discountCodes.usedCount} + 1` })
      .where(and(eq(discountCodes.id, applied.discountCodeId), sql`(${discountCodes.maxUses} is null or ${discountCodes.usedCount} < ${discountCodes.maxUses})`))
      .returning({ id: discountCodes.id });
    if (res.length === 0) throw new Error("code_used_up");
  }
  if (applied?.kind === "referral") {
    // Checked again here because the phone is only certain now.
    const [r] = await tx
      .select({ n: count() })
      .from(orders)
      .where(and(eq(orders.phone, o.phone), ne(orders.status, "cancelled"), ne(orders.id, o.id)));
    if ((r?.n ?? 0) > 0) throw new Error("referral_not_first_order");
  }
  if (creditUsed > 0) {
    if (!o.customerId) throw new Error("credit_changed");
    const res = await tx
      .update(customers)
      .set({ creditBalance: sql`${customers.creditBalance} - ${creditUsed}` })
      .where(and(eq(customers.id, o.customerId), sql`${customers.creditBalance} >= ${creditUsed}`))
      .returning({ id: customers.id });
    if (res.length === 0) throw new Error("credit_changed");
    await tx.insert(creditLedger).values({ customerId: o.customerId, amount: -creditUsed, reason: "order_payment", orderId: o.id });
  }
}

type OrderRow = typeof orders.$inferSelect;

/**
 * Called inside updateOrderStatus' transaction.
 * delivered: the referrer earns their credit (once).
 * cancelled: credit spent comes back, the code use is freed, and a referral reward already paid is taken back
 * (only as much as the referrer still has).
 */
export async function onOrderStatusChange(tx: Tx, o: OrderRow, next: OrderRow["status"]) {
  const patch: Partial<typeof orders.$inferInsert> = {};
  if (next === "delivered" && o.referrerId && o.referralReward > 0 && !o.referralRewardedAt) {
    await tx.update(customers).set({ creditBalance: sql`${customers.creditBalance} + ${o.referralReward}` }).where(eq(customers.id, o.referrerId));
    await tx.insert(creditLedger).values({ customerId: o.referrerId, amount: o.referralReward, reason: "referral_reward", orderId: o.id });
    patch.referralRewardedAt = new Date();
  }
  if (next === "cancelled") {
    if (o.creditUsed > 0 && o.customerId) {
      await tx.update(customers).set({ creditBalance: sql`${customers.creditBalance} + ${o.creditUsed}` }).where(eq(customers.id, o.customerId));
      await tx.insert(creditLedger).values({ customerId: o.customerId, amount: o.creditUsed, reason: "order_refund", orderId: o.id });
    }
    if (o.discountCodeId) {
      await tx.update(discountCodes).set({ usedCount: sql`greatest(${discountCodes.usedCount} - 1, 0)` }).where(eq(discountCodes.id, o.discountCodeId));
    }
    if (o.referrerId && o.referralRewardedAt) {
      const [ref] = await tx.select({ bal: customers.creditBalance }).from(customers).where(eq(customers.id, o.referrerId)).for("update");
      const take = Math.min(ref?.bal ?? 0, o.referralReward);
      if (take > 0) {
        await tx.update(customers).set({ creditBalance: sql`${customers.creditBalance} - ${take}` }).where(eq(customers.id, o.referrerId));
        await tx.insert(creditLedger).values({ customerId: o.referrerId, amount: -take, reason: "referral_reversal", orderId: o.id });
      }
    }
  }
  return patch;
}

export async function getCreditBalance(customerId: number) {
  const c = await db.query.customers.findFirst({ where: eq(customers.id, customerId), columns: { creditBalance: true } });
  return c?.creditBalance ?? 0;
}

/** Everything the account page shows about credit and referrals. */
export async function getRewardsSummary(customerId: number) {
  const [balance, ledger, refs] = await Promise.all([
    getCreditBalance(customerId),
    db.select().from(creditLedger).where(and(eq(creditLedger.customerId, customerId), isNull(creditLedger.productId))).orderBy(desc(creditLedger.createdAt), desc(creditLedger.id)).limit(20),
    db
      .select({ rewarded: orders.referralRewardedAt, status: orders.status })
      .from(orders)
      .where(eq(orders.referrerId, customerId)),
  ]);
  const earned = refs.filter((r) => r.rewarded && r.status !== "cancelled").length;
  const pending = refs.filter((r) => !r.rewarded && r.status !== "cancelled").length;
  return { balance, ledger, earned, pending };
}
