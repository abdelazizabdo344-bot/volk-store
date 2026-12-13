/**
 * Per-product size guide. Measurements are garment measurements in centimetres,
 * typed by the owner in Admin > Products. Labels live here so the admin and the
 * store use the same names in Arabic and English.
 */
export const MEASURES = ["chest", "length", "shoulder", "sleeve", "waist", "hip", "inseam"] as const;
export type Measure = (typeof MEASURES)[number];

export type SizeChart = {
  measures: Measure[];
  rows: { size: string; values: (number | null)[] }[];
};

export const MEASURE_LABELS: Record<Measure, { ar: string; en: string }> = {
  chest: { ar: "عرض الصدر", en: "Chest width" },
  length: { ar: "الطول", en: "Length" },
  shoulder: { ar: "الكتف", en: "Shoulder" },
  sleeve: { ar: "طول الكم", en: "Sleeve" },
  waist: { ar: "الوسط", en: "Waist" },
  hip: { ar: "الأرداف", en: "Hip" },
  inseam: { ar: "طول الرجل من جوه", en: "Inseam" },
};

/** Keeps only sizes that still exist and columns with at least one number. */
export function cleanSizeChart(chart: SizeChart | null | undefined, sizes: string[]): SizeChart | null {
  if (!chart || !chart.measures?.length) return null;
  const rows = sizes
    .map((size) => chart.rows.find((r) => r.size === size))
    .filter((r): r is SizeChart["rows"][number] => !!r && r.values.some((v) => typeof v === "number"));
  const keep = chart.measures.map((_, i) => rows.some((r) => typeof r.values[i] === "number"));
  const measures = chart.measures.filter((_, i) => keep[i]);
  if (!measures.length || !rows.length) return null;
  return { measures, rows: rows.map((r) => ({ size: r.size, values: r.values.filter((_, i) => keep[i]) })) };
}
