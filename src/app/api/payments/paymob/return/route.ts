import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/lib/db";
import { paymob } from "@/server/payments";
import { applyPaymentResult } from "@/server/payments/apply";

/** Where Paymob sends the shopper back. Shows their order page; the webhook is the source of truth. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const site = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  const p = url.searchParams;
  const ref = p.get("merchant_order_id") ?? p.get("special_reference") ?? "";
  const o = ref ? await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, ref) }) : null;
  if (!o) return NextResponse.redirect(`${site}/ar`);
  const verified = paymob.verifyResponseCallback(p);
  const success = verified && p.get("success") === "true" && p.get("pending") !== "true";
  if (verified) await applyPaymentResult(o.orderNumber, success, p.get("id") ?? "", Number(p.get("amount_cents")) || null);
  return NextResponse.redirect(`${site}/${o.locale}/order/${o.orderNumber}?t=${o.accessToken}${success ? "" : "&pay=failed"}`);
}
