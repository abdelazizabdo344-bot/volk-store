import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * Image storage. Every upload is checked, resized to max 1800px and saved as WebP.
 * Driver "local" writes to public/uploads (works on a VPS/Docker with a persistent disk).
 * For serverless hosting (Vercel) add an S3 / Supabase Storage driver here.
 */
const MAX_BYTES = 10 * 1024 * 1024;
/** Uploaded files live outside public/ (next start only serves public/ files present at build time). */
export const uploadRoot = () => path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "storage", "uploads"));

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export async function saveImage(file: File, folder: "products" | "site") {
  if (!ALLOWED.has(file.type)) throw new Error("unsupported_image_type");
  if (file.size > MAX_BYTES) throw new Error("image_too_large");
  const input = Buffer.from(await file.arrayBuffer());
  const img = sharp(input, { failOn: "error" }).rotate();
  const meta = await img.metadata();
  if (!meta.width || !meta.height) throw new Error("invalid_image");
  const out = await img
    .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver !== "local") throw new Error(`storage_driver_${driver}_not_implemented`);
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString("hex")}.webp`;
  const dir = path.join(uploadRoot(), folder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), out.data);
  return { url: `/uploads/${folder}/${name}`, width: out.info.width, height: out.info.height };
}

export async function deleteImage(url: string) {
  if (!url.startsWith("/uploads/")) return;
  const root = uploadRoot();
  const p = path.normalize(path.join(root, url.slice("/uploads/".length)));
  if (!p.startsWith(root + path.sep)) return;
  await fs.unlink(p).catch(() => {});
}
