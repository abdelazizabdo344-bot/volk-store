import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiError, readJson } from "@/lib/api";
import { db, schema } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { checkoutSchema } from "@/schemas/checkout";
import { getCustomer } from "@/server/auth";
import { OrderError, placeOrder } from "@/server/orders";
import { REF_COOKIE } from "@/server/product-referrals";
import { startOnlinePayment } from "@/server/payments";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function POST(req: Request) {
  if (!(await rateLimit("orders", 8, 10 * 60_000))) return apiError(429, "rate");
  let raw: unknown;
  try {
    raw = await readJson(req);
  } catch {
    return apiError(400, "generic");
  }
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) {
      const k = String(i.path[0]);
      if (k === "items") return apiError(400, "stock");
      if (!fields[k]) fields[k] = ["name", "phone", "email", "zone", "area", "address"].includes(i.message) ? i.message : "generic";
    }
    return apiError(400, "validation", { fields });
  }
  const input = parsed.data;
  const customer = await getCustomer();
  try {
    const { order, lines } = await placeOrder(input, { customerId: customer?.id ?? null, refCookie: (await cookies()).get(REF_COOKIE)?.value ?? null });
    const out = { orderNumber: order.orderNumber, token: order.accessToken } as Record<string, unknown>;
    if (input.paymentMethod !== "cod") {
      try {
        const pay = await startOnlinePayment({
          method: input.paymentMethod,
          orderNumber: order.orderNumber,
          amountEgp: order.total,
          customer: { fullName: order.fullName, phone: order.phone, email: order.email, governorate: order.governorate, address: `${order.area}, ${order.address}` },
          items: lines.map((l) => ({ name: l.nameEn, unitPriceEgp: l.unitPrice, quantity: l.quantity })),
          shippingEgp: order.shippingFee,
          siteUrl: SITE(),
        });
        await db.update(schema.orders).set({ paymentReference: pay.reference }).where(eq(schema.orders.id, order.id));
        out.redirectUrl = pay.redirectUrl;
      } catch (e) {
        console.error("payment start failed", order.orderNumber, e instanceof Error ? e.message : e);
        await db.update(schema.orders).set({ paymentStatus: "failed" }).where(eq(schema.orders.id, order.id));
        out.paymentError = true;
      }
    }
    return NextResponse.json(out, { status: 201 });
  } catch (e) {
    if (e instanceof OrderError) {
      const code = e.code === "invalid_phone" ? "phone" : e.code;
      const status = code === "stock" ? 409 : 400;
      return apiError(status, code, e.details ? { detail: e.details } : {});
    }
    console.error("order failed", e);
    return apiError(500, "generic");
  }
}
