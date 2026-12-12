import { NextResponse } from "next/server";

export const apiError = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error: { code, ...extra } }, { status });

export async function readJson(req: Request, maxBytes = 64_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new Error("too_large");
  return JSON.parse(text);
}
