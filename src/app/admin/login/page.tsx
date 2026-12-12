import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/Logo";
import { getAdmin } from "@/server/auth";

export const metadata = { title: "دخول" };

export default async function AdminLogin() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="min-h-dvh grid place-items-center px-5">
      <div className="w-full max-w-sm">
        <Logo className="h-8 w-auto mx-auto" />
        <p className="eyebrow text-mute text-center mt-3">لوحة التحكم</p>
        <div className="mt-10"><LoginForm /></div>
      </div>
    </main>
  );
}
