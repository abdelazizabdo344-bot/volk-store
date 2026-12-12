"use client";

import { useState } from "react";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

export function Newsletter({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  return (
    <section className="bg-ink text-paper on-dark">
      <div className="container-x py-16 sm:py-20 grid md:grid-cols-2 gap-8 items-end">
        <div>
          <h2 className="display text-4xl sm:text-5xl">{t.home.newsletterTitle}</h2>
          <p className="mt-3 text-paper/70">{t.home.newsletterBody}</p>
        </div>
        {state === "ok" ? (
          <p className="text-lg" role="status">{t.home.newsletterOk}</p>
        ) : (
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setState("busy");
              const email = new FormData(e.currentTarget).get("email");
              const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
              setState(r.ok ? "ok" : "err");
            }}
          >
            <input name="email" type="email" required placeholder="email@example.com" className="field flex-1 bg-transparent border-white/30 text-paper" dir="ltr" aria-label="Email" />
            <button className="btn btn-light" disabled={state === "busy"}>{t.home.newsletterCta}</button>
          </form>
        )}
        {state === "err" ? <p className="text-sm text-red-300" role="alert">{t.common.error}</p> : null}
      </div>
    </section>
  );
}
