import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, readJson } from "@/lib/api";
import { db, schema } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/server/settings";

/**
 * Stores sign-ups only while the newsletter is switched on in the admin. Sending is done by
 * whatever email service the owner connects later; nothing is sent from here.
 */
export async function POST(req: Request) {
  const s = await getSettings();
  if (!s.newsletter.enabled) return apiError(404, "disabled");
  if (!(await rateLimit("newsletter", 5, 10 * 60_000))) return apiError(429, "rate");
  let email: string;
  try {
    email = z.object({ email: z.string().trim().toLowerCase().email().max(120) }).parse(await readJson(req, 2000)).email;
  } catch {
    return apiError(400, "validation");
  }
  await db.insert(schema.newsletterSubscribers).values({ email }).onConflictDoNothing();
  return NextResponse.json({ ok: true });
}
