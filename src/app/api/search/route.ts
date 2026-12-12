import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { searchProducts } from "@/server/catalog";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const ar = url.searchParams.get("locale") !== "en";
  if (q.length < 2) return NextResponse.json({ items: [] });
  if (!(await rateLimit("search", 120, 60_000))) return NextResponse.json({ items: [] }, { status: 429 });
  const { items, total } = await searchProducts({ q, limit: 6 });
  return NextResponse.json({
    total,
    items: items.map((p) => ({ slug: p.slug, name: ar ? p.nameAr : p.nameEn, price: p.price, image: p.images[0]?.url ?? null })),
  });
}
