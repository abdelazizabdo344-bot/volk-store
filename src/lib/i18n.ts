export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ar";
export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);
export const dirOf = (l: Locale) => (l === "ar" ? "rtl" : "ltr");

/** Pick the Arabic or English field of a bilingual record */
export function tr<T extends Record<string, unknown>>(row: T, base: string, l: Locale): string {
  const key = `${base}${l === "ar" ? "Ar" : "En"}`;
  const other = `${base}${l === "ar" ? "En" : "Ar"}`;
  return (row[key] as string) || (row[other] as string) || "";
}

export function formatEGP(amount: number, l: Locale) {
  const n = new Intl.NumberFormat(l === "ar" ? "ar-EG" : "en-EG", { maximumFractionDigits: 0 }).format(amount);
  return l === "ar" ? `${n} ج.م` : `EGP ${n}`;
}

export function formatDate(d: Date | string, l: Locale) {
  return new Intl.DateTimeFormat(l === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(d));
}
