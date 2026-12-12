import "server-only";
import { headers } from "next/headers";

/**
 * Simple in-memory fixed-window limiter. Good for one server; use Redis/Upstash
 * when running several instances.
 */
const buckets = new Map<string, { count: number; reset: number }>();

export async function clientIp() {
  const h = await headers();
  // x-real-ip is set by the hosting proxy (Vercel, nginx). Otherwise take the last hop of
  // x-forwarded-for, which the nearest proxy appended and the client cannot forge.
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",").pop()?.trim() || "local";
}

export async function rateLimit(key: string, limit: number, windowMs: number) {
  const id = `${key}:${await clientIp()}`;
  const now = Date.now();
  const b = buckets.get(id);
  if (!b || b.reset < now) {
    buckets.set(id, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count += 1;
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  return b.count <= limit;
}
