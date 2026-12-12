import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, readJson } from "@/lib/api";
import { cartLineSchema } from "@/schemas/checkout";
import { quoteCart } from "@/server/orders";

const body = z.object({ items: z.array(cartLineSchema).max(30), zoneId: z.number().int().positive().nullable().optional() });

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = body.safeParse(await readJson(req));
  } catch {
    return apiError(400, "bad_request");
  }
  if (!parsed.success) return apiError(400, "validation");
  return NextResponse.json(await quoteCart(parsed.data.items, parsed.data.zoneId ?? null));
}
