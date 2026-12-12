"use client";
import { useActionState } from "react";
import { savePage, type FormState } from "@/server/actions/admin";
import { AField, ATextarea, FormMessage, SaveButton } from "./FormBits";

export function PageForm({ p }: { p: { slug: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string } }) {
  const [state, action] = useActionState<FormState, FormData>(savePage, undefined);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="slug" value={p.slug} />
      <div className="grid sm:grid-cols-2 gap-5">
        <AField label="العنوان بالعربي" name="titleAr" defaultValue={p.titleAr} />
        <AField label="العنوان بالإنجليزي" name="titleEn" defaultValue={p.titleEn} dir="ltr" />
      </div>
      <ATextarea label="المحتوى بالعربي" name="bodyAr" defaultValue={p.bodyAr} rows={16} />
      <ATextarea label="المحتوى بالإنجليزي" name="bodyEn" defaultValue={p.bodyEn} rows={16} dir="ltr" />
      <p className="text-xs text-mute">سطر يبدأ بـ ### بيبقى عنوان، وسطر يبدأ بـ - بيبقى نقطة في ليستة، وسطر فاضي بيفصل الفقرات.</p>
      <div className="flex items-center gap-4"><SaveButton /><FormMessage state={state} /></div>
    </form>
  );
}
