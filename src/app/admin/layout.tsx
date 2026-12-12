import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = { title: { default: "لوحة التحكم | VOLK", template: "%s | VOLK Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-paper text-ink antialiased min-h-dvh">{children}</body>
    </html>
  );
}
