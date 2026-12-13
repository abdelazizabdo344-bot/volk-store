import Link from "next/link";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/server/auth";
import { getCategories } from "@/server/catalog";

export const metadata = { title: "منتج جديد" };

export default async function NewProduct() {
  await requireAdmin();
  const cats = await getCategories();
  return (
    <div>
      <Link href="/admin/products" className="text-sm text-mute">→ المنتجات</Link>
      <h1 className="display text-4xl mt-2 mb-8">منتج جديد</h1>
      <ProductForm
        categories={cats}
        product={{ nameAr: "", nameEn: "", slug: "", categoryId: null, descriptionAr: "", descriptionEn: "", materialsAr: "", materialsEn: "", sizeChart: null, modelHeight: null, modelSize: null, price: null, compareAtPrice: null, status: "draft", featured: false, variants: [], images: [] }}
      />
    </div>
  );
}
