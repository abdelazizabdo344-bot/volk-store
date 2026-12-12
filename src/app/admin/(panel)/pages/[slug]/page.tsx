import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageForm } from "@/components/admin/PageForm";
import { db, schema } from "@/lib/db";
import { requireAdmin } from "@/server/auth";

export const metadata = { title: "تعديل صفحة" };

export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin("owner");
  const p = await db.query.contentPages.findFirst({ where: eq(schema.contentPages.slug, (await params).slug) });
  if (!p) notFound();
  return (
    <div className="max-w-4xl">
      <div className="flex justify-between"><Link href="/admin/pages" className="text-sm text-mute">→ الصفحات</Link><Link href={`/ar/${p.slug}`} target="_blank" className="text-sm underline">شوفها في المتجر</Link></div>
      <h1 className="display text-4xl mt-2 mb-8">{p.titleAr}</h1>
      <PageForm p={p} />
    </div>
  );
}
