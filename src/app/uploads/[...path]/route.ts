import fs from "node:fs/promises";
import path from "node:path";
import { uploadRoot } from "@/server/storage";

/** Serves uploaded images (WebP only) with long-lived caching. File names are random and never reused. */
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  if (parts.length !== 2 || !/^(products|site)$/.test(parts[0]) || !/^[a-z0-9-]+\.webp$/.test(parts[1])) return new Response("Not found", { status: 404 });
  const root = uploadRoot();
  const file = path.join(root, parts[0], parts[1]);
  try {
    const data = await fs.readFile(file);
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
