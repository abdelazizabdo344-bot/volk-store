import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { db, schema } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { getCategories } from "@/server/catalog";

export const metadata = { title: "تعديل منتج" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [p, cats] = await Promise.all([
    db.query.products.findFirst({ where: eq(schema.products.id, id), with: { variants: true, images: { orderBy: [asc(schema.productImages.sort), asc(schema.productImages.id)] } } }),
    getCategories(),
  ]);
  if (!p) notFound();
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <Link href="/admin/products" className="text-sm text-mute">→ المنتجات</Link>
        {p.status === "active" ? <Link href={`/ar/product/${p.slug}`} target="_blank" className="text-sm underline">شوفه في المتجر</Link> : null}
      </div>
      <h1 className="display text-4xl mt-2 mb-8">{p.nameAr} {p.isTest ? <span className="text-base bg-danger text-paper px-2 align-middle">تجربة</span> : null}</h1>
      <ProductForm key={p.updatedAt.toISOString()} categories={cats} saved={!!(await searchParams).saved} product={{ ...p, categoryId: p.categoryId }} />
    </div>
  );
}
