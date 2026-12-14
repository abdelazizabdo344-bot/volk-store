import Link from "next/link";
import { Logo, Metal } from "@/components/Logo";
import { IconFacebook, IconInstagram, IconTikTok, IconWhatsApp } from "@/components/Icons";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import type { StoreSettings } from "@/lib/settings-defaults";

type Cat = { slug: string; nameAr: string; nameEn: string };

export function Footer({ locale, categories, settings }: { locale: Locale; categories: Cat[]; settings: StoreSettings }) {
  const t = getDict(locale);
  const L = (p: string) => `/${locale}${p}`;
  const social = [
    settings.social.instagram && { href: settings.social.instagram, label: "Instagram", Icon: IconInstagram },
    settings.social.facebook && { href: settings.social.facebook, label: "Facebook", Icon: IconFacebook },
    settings.social.tiktok && { href: settings.social.tiktok, label: "TikTok", Icon: IconTikTok },
    settings.store.whatsappNumber && { href: `https://wa.me/${settings.store.whatsappNumber}`, label: "WhatsApp", Icon: IconWhatsApp },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof IconInstagram }[];

  return (
    <footer className="bg-ink text-paper on-dark mt-24">
      <div className="container-x pt-16 pb-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo className="h-7 w-auto" />
            <p className="latin-display text-paper/40 text-lg mt-4">{t.brandLine}</p>
            {social.length ? (
              <ul className="flex gap-2 mt-6">
                {social.map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid place-items-center size-10 border border-white/20 hover:bg-paper hover:text-ink transition-colors">
                      <Icon />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <FooterCol title={t.footer.shop}>
            {categories.map((c) => (
              <Link key={c.slug} href={L(`/shop?category=${c.slug}`)} className="link-draw">
                {locale === "ar" ? c.nameAr : c.nameEn}
              </Link>
            ))}
            <Link href={L("/shop")} className="link-draw">{t.nav.newIn}</Link>
          </FooterCol>
          <FooterCol title={t.footer.help}>
            <Link href={L("/track")} className="link-draw">{t.footer.track}</Link>
            <Link href={L("/faq")} className="link-draw">{t.footer.faq}</Link>
            <Link href={L("/shipping-policy")} className="link-draw">{t.footer.shippingPolicy}</Link>
            <Link href={L("/returns")} className="link-draw">{t.footer.returns}</Link>
            <Link href={L("/contact")} className="link-draw">{t.footer.contact}</Link>
          </FooterCol>
          <FooterCol title={t.footer.brand}>
            <Link href={L("/about")} className="link-draw"><Metal text={t.footer.about} /></Link>
            <Link href={L("/privacy")} className="link-draw">{t.footer.privacy}</Link>
            <Link href={L("/terms")} className="link-draw">{t.footer.terms}</Link>
          </FooterCol>
        </div>
        <div className="mt-16 overflow-hidden" aria-hidden="true">
          <Logo flat className="w-full h-auto text-paper/[0.06]" />
        </div>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-between text-xs text-paper/50">
          <p>© {new Date().getFullYear()} <span className="vk-metal">VOLK</span>. {t.footer.rights}</p>
          <p>{t.footer.payments}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="eyebrow text-paper/50 mb-4"><Metal text={title} /></h3>
      <div className="flex flex-col items-start gap-3 text-sm">{children}</div>
    </div>
  );
}
