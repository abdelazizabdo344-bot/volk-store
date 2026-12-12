import crypto from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

/** e.g. VLK-261212-7KQ4M  (date in Cairo time + 5 random chars) */
export function newOrderNumber(now = new Date()) {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "2-digit", month: "2-digit", day: "2-digit" })
    .format(now)
    .replaceAll("-", "");
  const bytes = crypto.randomBytes(5);
  let tail = "";
  for (const b of bytes) tail += ALPHABET[b % ALPHABET.length];
  return `VLK-${d}-${tail}`;
}

export const newAccessToken = () => crypto.randomBytes(24).toString("base64url");
