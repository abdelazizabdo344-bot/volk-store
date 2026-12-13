"use client";
import { useActionState, useMemo, useState } from "react";
import { deleteProduct, saveProduct, type FormState } from "@/server/actions/admin";
import { MEASURE_LABELS, MEASURES, type Measure, type SizeChart } from "@/lib/size-chart";
import { ATextarea, AField, FormMessage, SaveButton } from "./FormBits";

type Color = { key: string; nameAr: string; nameEn: string; hex: string };
type Variant = { size: string; colorKey: string; colorNameAr: string; colorNameEn: string; colorHex: string; sku: string | null; stock: number };
type Img = { id: number; url: string; kind: string; colorKey: string | null; sort: number };
export type ProductFormData = {
  id?: number;
  nameAr: string; nameEn: string; slug: string; categoryId: number | null;
  descriptionAr: string; descriptionEn: string; materialsAr: string; materialsEn: string;
  price: number | null; compareAtPrice: number | null; status: "draft" | "active" | "archived"; featured: boolean; isTest?: boolean;
  sizeChart?: SizeChart | null; modelHeight?: number | null; modelSize?: string | null;
  variants: Variant[]; images: Img[];
};

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const keyOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `c${Math.random().toString(36).slice(2, 6)}`;

export function ProductForm({ product, categories, saved }: { product: ProductFormData; categories: { id: number; nameAr: string }[]; saved?: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(saveProduct, saved ? { ok: true } : undefined);
  const initialColors = useMemo(() => {
    const m = new Map<string, Color>();
    for (const v of product.variants) if (!m.has(v.colorKey)) m.set(v.colorKey, { key: v.colorKey, nameAr: v.colorNameAr, nameEn: v.colorNameEn, hex: v.colorHex });
    return [...m.values()];
  }, [product.variants]);
  const [colors, setColors] = useState<Color[]>(initialColors);
  const [sizes, setSizes] = useState<string[]>(() => {
    const s = [...new Set(product.variants.map((v) => v.size))];
    return s.length ? s.sort((a, b) => SIZES.indexOf(a) - SIZES.indexOf(b)) : [];
  });
  const [stock, setStock] = useState<Record<string, number>>(() => Object.fromEntries(product.variants.map((v) => [`${v.size}|${v.colorKey}`, v.stock])));
  const [skus] = useState<Record<string, string>>(() => Object.fromEntries(product.variants.map((v) => [`${v.size}|${v.colorKey}`, v.sku ?? ""])));
  const [images, setImages] = useState(product.images.map((i) => ({ ...i, remove: false })));
  const [newColor, setNewColor] = useState<Color>({ key: "", nameAr: "", nameEn: "", hex: "#000000" });
  const [customSize, setCustomSize] = useState("");
  const [measures, setMeasures] = useState<Measure[]>(() => product.sizeChart?.measures ?? []);
  const [cm, setCm] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const r of product.sizeChart?.rows ?? []) product.sizeChart!.measures.forEach((m, i) => { const v = r.values[i]; if (typeof v === "number") out[`${r.size}|${m}`] = String(v); });
    return out;
  });
  const [modelSize, setModelSize] = useState(product.modelSize ?? "");

  const variantsJson = JSON.stringify(
    colors.flatMap((c) =>
      sizes.map((s) => ({ size: s, colorKey: c.key, colorNameAr: c.nameAr, colorNameEn: c.nameEn, colorHex: c.hex, sku: skus[`${s}|${c.key}`] ?? "", stock: Math.max(0, Math.floor(stock[`${s}|${c.key}`] ?? 0)) })),
    ),
  );
  const toNum = (v: string | undefined) => { const n = Number(String(v ?? "").replace(",", ".").trim()); return v && v.trim() && Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null; };
  const sizeChartJson = measures.length
    ? JSON.stringify({ measures, rows: sizes.map((s) => ({ size: s, values: measures.map((m) => toNum(cm[`${s}|${m}`])) })) })
    : "";
  const toggleMeasure = (m: Measure) => setMeasures((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : MEASURES.filter((x) => cur.includes(x) || x === m)));
  const imageMetaJson = JSON.stringify(images.map((i, idx) => ({ id: i.id, kind: i.kind === "model" ? "model" : "product", colorKey: i.colorKey || null, sort: idx, remove: i.remove })));

  const addColor = () => {
    if (!newColor.nameAr.trim() || !newColor.nameEn.trim()) return;
    const key = keyOf(newColor.nameEn);
    if (colors.some((c) => c.key === key)) return;
    setColors([...colors, { ...newColor, key, nameAr: newColor.nameAr.trim(), nameEn: newColor.nameEn.trim() }]);
    setNewColor({ key: "", nameAr: "", nameEn: "", hex: "#000000" });
  };
  const toggleSize = (s: string) => setSizes((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s].sort((a, b) => (SIZES.indexOf(a) + 99 * +(SIZES.indexOf(a) < 0)) - (SIZES.indexOf(b) + 99 * +(SIZES.indexOf(b) < 0)))));
  const move = (i: number, d: -1 | 1) => setImages((cur) => {
    const j = i + d;
    if (j < 0 || j >= cur.length) return cur;
    const n = [...cur];
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });

  return (
    <div className="space-y-10">
      <form action={action} className="space-y-10" encType="multipart/form-data">
        {product.id ? <input type="hidden" name="id" value={product.id} /> : null}
        <input type="hidden" name="variants" value={variantsJson} />
        <input type="hidden" name="imageMeta" value={imageMetaJson} />
        <input type="hidden" name="sizeChart" value={sizeChartJson} />

        <section className="grid sm:grid-cols-2 gap-5">
          <AField label="الاسم بالعربي" name="nameAr" defaultValue={product.nameAr} required />
          <AField label="الاسم بالإنجليزي" name="nameEn" defaultValue={product.nameEn} dir="ltr" required />
          <div>
            <label className="label" htmlFor="categoryId">القسم</label>
            <select id="categoryId" name="categoryId" defaultValue={product.categoryId ?? ""} required className="field">
              <option value="" disabled>اختار</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
            </select>
          </div>
          <AField label="رابط المنتج (اختياري)" name="slug" defaultValue={product.slug} dir="ltr" hint="لو سبته فاضي هيتعمل من الاسم الإنجليزي" />
          <AField label="السعر (ج.م)" name="price" type="number" min={1} step={1} defaultValue={product.price ?? ""} required dir="ltr" />
          <AField label="السعر قبل الخصم (اختياري)" name="compareAtPrice" type="number" min={1} step={1} defaultValue={product.compareAtPrice ?? ""} dir="ltr" />
          <ATextarea label="الوصف بالعربي" name="descriptionAr" defaultValue={product.descriptionAr} />
          <ATextarea label="الوصف بالإنجليزي" name="descriptionEn" defaultValue={product.descriptionEn} dir="ltr" />
          <ATextarea label="الخامة بالعربي" name="materialsAr" defaultValue={product.materialsAr} rows={2} />
          <ATextarea label="الخامة بالإنجليزي" name="materialsEn" defaultValue={product.materialsEn} rows={2} dir="ltr" />
        </section>

        <section>
          <h2 className="font-bold text-lg">الألوان</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {colors.map((c) => (
              <li key={c.key} className="flex items-center gap-2 border border-line px-3 py-1.5 text-sm">
                <span className="size-4 border border-line" style={{ background: c.hex }} aria-hidden />
                {c.nameAr} / {c.nameEn}
                <button type="button" onClick={() => setColors(colors.filter((x) => x.key !== c.key))} className="text-mute hover:text-danger" aria-label={`شيل ${c.nameAr}`}>×</button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div><label className="label" htmlFor="cAr">اللون بالعربي</label><input id="cAr" className="field w-36" value={newColor.nameAr} onChange={(e) => setNewColor({ ...newColor, nameAr: e.target.value })} placeholder="أسود" /></div>
            <div><label className="label" htmlFor="cEn">بالإنجليزي</label><input id="cEn" className="field w-36" dir="ltr" value={newColor.nameEn} onChange={(e) => setNewColor({ ...newColor, nameEn: e.target.value })} placeholder="Black" /></div>
            <div><label className="label" htmlFor="cHex">الدرجة</label><input id="cHex" type="color" className="h-11 w-14 border border-line bg-paper" value={newColor.hex} onChange={(e) => setNewColor({ ...newColor, hex: e.target.value })} /></div>
            <button type="button" onClick={addColor} className="btn btn-ghost">+ ضيف اللون</button>
          </div>
        </section>

        <section>
          <h2 className="font-bold text-lg">المقاسات</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...new Set([...SIZES, ...sizes])].map((s) => (
              <button type="button" key={s} onClick={() => toggleSize(s)} aria-pressed={sizes.includes(s)} className="chip num">{s}</button>
            ))}
            <input value={customSize} onChange={(e) => setCustomSize(e.target.value.toUpperCase().slice(0, 10))} placeholder="مقاس تاني" className="field w-28 h-10" dir="ltr" aria-label="مقاس تاني" />
            <button type="button" className="btn btn-ghost h-10" onClick={() => { if (customSize && !sizes.includes(customSize)) setSizes([...sizes, customSize]); setCustomSize(""); }}>ضيف</button>
          </div>
        </section>

        {colors.length && sizes.length ? (
          <section>
            <h2 className="font-bold text-lg">المخزون</h2>
            <p className="text-sm text-mute">عدد القطع المتاحة من كل مقاس ولون. صفر يعني نفد، والمقاس هيظهر مقفول للعميل.</p>
            <div className="mt-3 overflow-x-auto">
              <table className="text-sm border-collapse">
                <thead>
                  <tr><th className="p-2 text-start font-semibold">اللون</th>{sizes.map((s) => <th key={s} className="p-2 font-semibold num">{s}</th>)}</tr>
                </thead>
                <tbody>
                  {colors.map((c) => (
                    <tr key={c.key} className="border-t border-line">
                      <td className="p-2 whitespace-nowrap"><span className="inline-block size-3 me-2 border border-line align-middle" style={{ background: c.hex }} />{c.nameAr}</td>
                      {sizes.map((s) => {
                        const k = `${s}|${c.key}`;
                        return (
                          <td key={k} className="p-1">
                            <input type="number" min={0} step={1} inputMode="numeric" aria-label={`مخزون ${c.nameAr} ${s}`} value={stock[k] ?? 0} onChange={(e) => setStock({ ...stock, [k]: Number(e.target.value) })} className="field h-10 w-20 text-center num" dir="ltr" />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <p className="text-sm text-mute">ضيف لون ومقاس علشان يظهر جدول المخزون.</p>
        )}

        <section>
          <h2 className="font-bold text-lg">دليل المقاسات</h2>
          <p className="text-sm text-mute">قيس القطعة نفسها وهي مفرودة واكتب الأرقام بالسنتي. اللي هتكتبه هنا هو اللي هيظهر للعميل في &quot;دليل المقاسات&quot; جنب اختيار المقاس. لو سبته فاضي الدليل مش هيظهر.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {MEASURES.map((m) => (
              <button type="button" key={m} onClick={() => toggleMeasure(m)} aria-pressed={measures.includes(m)} className="chip">{MEASURE_LABELS[m].ar}</button>
            ))}
          </div>
          {measures.length && sizes.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="text-sm border-collapse">
                <thead>
                  <tr><th className="p-2 text-start font-semibold">المقاس</th>{measures.map((m) => <th key={m} className="p-2 font-semibold whitespace-nowrap">{MEASURE_LABELS[m].ar} (سم)</th>)}</tr>
                </thead>
                <tbody>
                  {sizes.map((s) => (
                    <tr key={s} className="border-t border-line">
                      <td className="p-2 font-semibold num">{s}</td>
                      {measures.map((m) => {
                        const k = `${s}|${m}`;
                        return (
                          <td key={k} className="p-1">
                            <input type="text" inputMode="decimal" aria-label={`${MEASURE_LABELS[m].ar} ${s}`} value={cm[k] ?? ""} onChange={(e) => setCm({ ...cm, [k]: e.target.value.replace(/[^0-9.,]/g, "").slice(0, 5) })} className="field h-10 w-20 text-center num" dir="ltr" placeholder="—" />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : measures.length ? (
            <p className="mt-3 text-sm text-mute">اختار المقاسات فوق علشان يظهر الجدول.</p>
          ) : (
            <p className="mt-3 text-sm text-mute">اختار المقاسات اللي هتقيسها (مثلاً عرض الصدر والطول وطول الكم).</p>
          )}
          <div className="mt-5 grid sm:grid-cols-2 gap-5 max-w-xl">
            <AField label="طول الموديل في الصور (سم، اختياري)" name="modelHeight" type="number" min={120} max={230} step={1} defaultValue={product.modelHeight ?? ""} dir="ltr" />
            <div>
              <label className="label" htmlFor="modelSize">مقاس اللي لابسه الموديل</label>
              <select id="modelSize" name="modelSize" value={modelSize} onChange={(e) => setModelSize(e.target.value)} className="field">
                <option value="">مش محدد</option>
                {[...new Set([...sizes, ...(modelSize ? [modelSize] : [])])].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <p className="mt-2 text-xs text-mute">لو كتبت الاتنين هيظهر للعميل: &quot;الموديل طوله ١٨٢ سم ولابس مقاس L&quot;.</p>
        </section>

        <section>
          <h2 className="font-bold text-lg">الصور</h2>
          {images.length ? (
            <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {images.map((img, i) => (
                <li key={img.id} className={`border border-line p-2 space-y-2 ${img.remove ? "opacity-40" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="w-full aspect-[3/4] object-cover bg-bone" />
                  <select aria-label="نوع الصورة" value={img.kind} onChange={(e) => setImages(images.map((x) => (x.id === img.id ? { ...x, kind: e.target.value } : x)))} className="field h-9 text-xs">
                    <option value="product">صورة منتج</option>
                    <option value="model">على موديل</option>
                  </select>
                  <select aria-label="لون الصورة" value={img.colorKey ?? ""} onChange={(e) => setImages(images.map((x) => (x.id === img.id ? { ...x, colorKey: e.target.value || null } : x)))} className="field h-9 text-xs">
                    <option value="">كل الألوان</option>
                    {colors.map((c) => <option key={c.key} value={c.key}>{c.nameAr}</option>)}
                  </select>
                  <div className="flex justify-between text-xs">
                    <button type="button" onClick={() => move(i, -1)} aria-label="قدّم">→</button>
                    <button type="button" onClick={() => setImages(images.map((x) => (x.id === img.id ? { ...x, remove: !x.remove } : x)))} className="text-danger">{img.remove ? "رجّعها" : "امسح"}</button>
                    <button type="button" onClick={() => move(i, 1)} aria-label="أخّر">←</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-4 grid sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-1">
              <label className="label" htmlFor="newImages">ارفع صور (JPG / PNG / WebP، لحد ١٠ ميجا)</label>
              <input id="newImages" name="newImages" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="block w-full text-sm" />
            </div>
            <div>
              <label className="label" htmlFor="newKind">نوع الصور الجديدة</label>
              <select id="newKind" name="newKind" className="field"><option value="product">صورة منتج</option><option value="model">على موديل</option></select>
            </div>
            <div>
              <label className="label" htmlFor="newColor">لونها</label>
              <select id="newColor" name="newColor" className="field"><option value="">كل الألوان</option>{colors.map((c) => <option key={c.key} value={c.key}>{c.nameAr}</option>)}</select>
            </div>
          </div>
          <p className="mt-2 text-xs text-mute">أول صورة هي اللي بتظهر في الكارت، والتانية بتظهر لما العميل يقف عليها.</p>
        </section>

        <section className="flex flex-wrap items-end gap-6">
          <div>
            <label className="label" htmlFor="status">الحالة</label>
            <select id="status" name="status" defaultValue={product.status} className="field">
              <option value="draft">مسودة (مش ظاهر)</option>
              <option value="active">منشور</option>
              <option value="archived">مؤرشف</option>
            </select>
          </div>
          <label className="flex items-center gap-2 h-11"><input type="checkbox" name="featured" defaultChecked={product.featured} className="size-4 accent-ink" /> منتج مميز</label>
        </section>

        <div className="sticky bottom-0 bg-paper/95 backdrop-blur border-t border-line py-4 flex items-center gap-4">
          <SaveButton label={product.id ? "حفظ التعديلات" : "إنشاء المنتج"} />
          <FormMessage state={state} />
        </div>
      </form>
      {product.id ? (
        <form action={deleteProduct} onSubmit={(e) => { if (!confirm("متأكد إنك عايز تمسح المنتج؟")) e.preventDefault(); }}>
          <input type="hidden" name="id" value={product.id} />
          <button className="text-sm text-danger underline">امسح المنتج</button>
          <p className="text-xs text-mute mt-1">لو عليه طلبات قديمة هيتأرشف بس، علشان سجل الطلبات يفضل كامل.</p>
        </form>
      ) : null}
    </div>
  );
}
