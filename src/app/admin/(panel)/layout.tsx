import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/Logo";
import { adminLogout } from "@/server/actions/admin";
import { requireAdmin } from "@/server/auth";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-dvh">
      <header className="bg-ink text-paper">
        <div className="container-x flex items-center gap-4 h-14">
          <Link href="/admin" aria-label="VOLK"><Logo className="h-5 w-auto" /></Link>
          <div className="flex-1 min-w-0"><AdminNav ownerOnly={admin.role === "owner"} /></div>
          <Link href="/ar" target="_blank" className="text-xs text-paper/70 hover:text-paper hidden sm:inline">افتح المتجر</Link>
          <form action={adminLogout}><button className="text-xs text-paper/70 hover:text-paper">خروج</button></form>
        </div>
      </header>
      <main className="container-x py-8 pb-24">{children}</main>
    </div>
  );
}
