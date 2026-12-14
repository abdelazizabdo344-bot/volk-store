"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin", "الرئيسية"],
  ["/admin/orders", "الطلبات"],
  ["/admin/products", "المنتجات"],
  ["/admin/referrals", "شارك واكسب"],
  ["/admin/discounts", "الخصومات"],
  ["/admin/settings", "الإعدادات"],
  ["/admin/pages", "الصفحات"],
] as const;

export function AdminNav({ ownerOnly }: { ownerOnly: boolean }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto no-scrollbar" aria-label="لوحة التحكم">
      {LINKS.filter(([href]) => ownerOnly || !["/admin/settings", "/admin/pages", "/admin/discounts", "/admin/referrals"].includes(href)).map(([href, label]) => {
        const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`px-3 py-2 text-sm whitespace-nowrap ${active ? "bg-paper text-ink font-semibold" : "text-paper/70 hover:text-paper"}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
