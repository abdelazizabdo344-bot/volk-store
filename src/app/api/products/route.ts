import { NextResponse } from "next/server";
import { getProductCardsByIds } from "@/server/catalog";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").slice(0, 60).map(Number);
  return NextResponse.json({ items: await getProductCardsByIds(ids) });
}
