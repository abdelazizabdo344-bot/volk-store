import { asc } from "drizzle-orm";
import Link from "next/link";
import { db, schema } from "@/lib/db";
import { requireAdmin } from "@/server/auth";

export const metadata = { title: "الصفحات" };

export default async function PagesAdmin() {
  await requireAdmin("owner");
  const pages = await db.select().from(schema.contentPages).orderBy(asc(schema.contentPages.slug));
  return (
    <div className="max-w-3xl">
      <h1 className="display text-4xl">الصفحات</h1>
      <p className="mt-2 text-sm text-mute">الكلام اللي بين [أقواس مربعة] لازم يتكتب قبل الإطلاق.</p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {pages.map((p) => {
          const todo = /\[[^\]]+\]/.test(p.bodyAr + p.bodyEn);
          return (
            <li key={p.slug}>
              <Link href={`/admin/pages/${p.slug}`} className="flex items-center justify-between py-3 hover:bg-bone/60">
                <span className="font-semibold">{p.titleAr}</span>
                <span className={`text-xs ${todo ? "text-danger" : "text-mute"}`}>{todo ? "محتاجة تكمّلها" : "جاهزة"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
