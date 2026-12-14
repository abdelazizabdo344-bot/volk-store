"use client";

import { useState } from "react";
import { IconWhatsApp } from "@/components/Icons";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

export function ReferralCard({ locale, code, link, body, minNote }: { locale: Locale; code: string; link: string; body: string; minNote?: string }) {
  const t = getDict(locale);
  const [copied, setCopied] = useState(false);
  const share = `https://wa.me/?text=${encodeURIComponent(t.account.shareText(code, link))}`;
  return (
    <section className="mt-12 bg-ink text-paper on-dark p-6 sm:p-8">
      <h2 className="display text-3xl sm:text-4xl">{t.account.referTitle}</h2>
      <p className="mt-3 text-paper/75 leading-relaxed max-w-xl">{body}</p>
      {minNote ? <p className="mt-1 text-sm text-paper/50">{minNote}</p> : null}
      <p className="eyebrow text-paper/50 mt-6">{t.account.yourCode}</p>
      <p className="latin-display text-4xl sm:text-5xl mt-2 tracking-[0.12em] num" dir="ltr">{code}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={share} target="_blank" rel="noopener noreferrer" className="btn btn-light">
          <IconWhatsApp /> {t.account.shareWhatsapp}
        </a>
        <button
          type="button"
          className="btn border border-paper/40 hover:bg-paper hover:text-ink transition-colors"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              /* clipboard blocked: the link is still shown below */
            }
          }}
        >
          {copied ? t.account.copied : t.account.copyLink}
        </button>
      </div>
      <p className="mt-3 text-xs text-paper/50 break-all" dir="ltr">{link}</p>
    </section>
  );
}
