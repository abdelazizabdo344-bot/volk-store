/** Normalises Egyptian mobile numbers to 01XXXXXXXXX. Returns null when invalid. */
export function normalizeEgPhone(input: string): string | null {
  const digits = input
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/\D/g, "");
  let n = digits;
  if (n.startsWith("0020")) n = "0" + n.slice(4);
  else if (n.startsWith("20") && n.length === 12) n = "0" + n.slice(2);
  else if (n.length === 10 && n.startsWith("1")) n = "0" + n;
  return /^01[0125]\d{8}$/.test(n) ? n : null;
}
