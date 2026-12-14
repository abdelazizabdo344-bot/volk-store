import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, readJson } from "@/lib/api";
import { cartLineSchema } from "@/schemas/checkout";
import { normalizeEgPhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { getCustomer } from "@/server/auth";
import { quoteCart } from "@/server/orders";

const body = z.object({
  items: z.array(cartLineSchema).max(30),
  zoneId: z.number().int().positive().nullable().optional(),
  code: z.string().trim().max(32).optional(),
  phone: z.string().trim().max(20).optional(),
  useCredit: z.boolean().optional(),
  useLinkCredit: z.boolean().optional(),
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = body.safeParse(await readJson(req));
  } catch {
    return apiError(400, "bad_request");
  }
  if (!parsed.success) return apiError(400, "validation");
  const { items, zoneId, code, phone, useCredit, useLinkCredit } = parsed.data;
  // Guessing codes: limit how often a code can be tried.
  if (code && !(await rateLimit("code-try", 40, 10 * 60_000))) return apiError(429, "rate");
  const customer = await getCustomer();
  const { _applied, _link, ...quote } = await quoteCart(items, zoneId ?? null, {
    code,
    phone: phone ? normalizeEgPhone(phone) : null,
    customerId: customer?.id ?? null,
    useCredit: !!useCredit,
    useLinkCredit: !!useLinkCredit,
  });
  void _applied;
  void _link;
  return NextResponse.json(quote);
}
