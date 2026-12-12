import { NextResponse } from "next/server";
import { paymob } from "@/server/payments";
import { applyPaymentResult } from "@/server/payments/apply";

/** Paymob "transaction processed" callback. Only trusted after the HMAC check. */
export async function POST(req: Request) {
  const hmac = new URL(req.url).searchParams.get("hmac") ?? "";
  let body: { type?: string; obj?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const obj = body.obj;
  if (body.type !== "TRANSACTION" || !obj || !paymob.verifyProcessedCallback(obj, hmac)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const order = obj.order as Record<string, unknown> | undefined;
  const ref = String(order?.merchant_order_id ?? obj.special_reference ?? "");
  if (!ref) return NextResponse.json({ ok: true });
  const success = obj.success === true && obj.pending !== true && obj.is_voided !== true && obj.is_refunded !== true;
  await applyPaymentResult(ref, success, String(obj.id ?? ""), typeof obj.amount_cents === "number" ? obj.amount_cents : Number(obj.amount_cents ?? NaN) || null);
  return NextResponse.json({ ok: true });
}
