import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db, schema } from "@/lib/db";

/** Records the result of an online payment on the order. Paid stays paid. */
export async function applyPaymentResult(orderNumber: string, success: boolean, transactionId: string, amountCents: number | null) {
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, orderNumber) });
  if (!o || o.paymentMethod === "cod" || o.paymentStatus === "paid") return o ?? null;
  if (success && amountCents !== null && amountCents !== o.total * 100) {
    console.error("paymob amount mismatch", orderNumber, amountCents, o.total * 100);
    return o;
  }
  const [u] = await db
    .update(schema.orders)
    .set({ paymentStatus: success ? "paid" : "failed", paymentReference: transactionId || o.paymentReference, updatedAt: new Date() })
    .where(and(eq(schema.orders.id, o.id), ne(schema.orders.paymentStatus, "paid")))
    .returning();
  await db.insert(schema.orderEvents).values({ orderId: o.id, status: o.status, actor: "paymob", note: success ? "payment received" : "payment failed" });
  return u ?? o;
}
