"use client";
import { useActionState, useState } from "react";
import { getDict } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { loginCustomer, registerCustomer, type AuthState } from "@/server/actions/customer";

export function AuthForms({ locale, next }: { locale: Locale; next?: string }) {
  const t = getDict(locale);
  const [regState, regAction, regPending] = useActionState<AuthState, FormData>(registerCustomer, undefined);
  const [mode, setMode] = useState<"login" | "register">(regState || next ? "register" : "login");
  const [loginState, loginAction, loginPending] = useActionState<AuthState, FormData>(loginCustomer, undefined);
  const msg = (s: AuthState) =>
    s?.error === "invalid" ? t.account.invalid : s?.error === "exists" ? t.account.exists : s?.error === "rate" ? t.checkout.errors.rate : s?.error === "fields" ? t.common.error : null;
  const bad = (f: string) => regState?.fields?.includes(f);
  return (
    <div className="max-w-md">
      <div role="tablist" className="flex gap-6 border-b border-line">
        {(["login", "register"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`pb-3 -mb-px text-sm font-semibold border-b-2 ${mode === m ? "border-ink" : "border-transparent text-mute"}`}>
            {m === "login" ? t.account.login : t.account.register}
          </button>
        ))}
      </div>
      <form action={loginAction} className="mt-8 space-y-5" hidden={mode !== "login"}>
          <input type="hidden" name="locale" value={locale} />
          {next ? <input type="hidden" name="next" value={next} /> : null}
          <div>
            <label className="label" htmlFor="identifier">{t.account.identifier}</label>
            <input id="identifier" name="identifier" required autoComplete="username" className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="lpassword">{t.account.password}</label>
            <input id="lpassword" name="password" type="password" required autoComplete="current-password" className="field" dir="ltr" />
          </div>
          {msg(loginState) ? <p className="text-danger text-sm" role="alert">{msg(loginState)}</p> : null}
          <button disabled={loginPending} className="btn btn-solid w-full">{loginPending ? t.common.loading : t.account.login}</button>
        </form>
        <form action={regAction} className="mt-8 space-y-5" hidden={mode !== "register"}>
          <input type="hidden" name="locale" value={locale} />
          {next ? <input type="hidden" name="next" value={next} /> : null}
          <div>
            <label className="label" htmlFor="name">{t.account.name}</label>
            <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" className="field" aria-invalid={bad("name")} />
          </div>
          <div>
            <label className="label" htmlFor="phone">{t.account.phone}</label>
            <input id="phone" name="phone" required inputMode="tel" autoComplete="tel" className="field num" dir="ltr" placeholder="01xxxxxxxxx" aria-invalid={bad("phone")} />
            {bad("phone") ? <p className="text-danger text-xs mt-1">{t.checkout.errors.phone}</p> : null}
          </div>
          <div>
            <label className="label" htmlFor="email">{t.account.email}</label>
            <input id="email" name="email" type="email" autoComplete="email" className="field" dir="ltr" aria-invalid={bad("email")} />
          </div>
          <div>
            <label className="label" htmlFor="rpassword">{t.account.password}</label>
            <input id="rpassword" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" dir="ltr" aria-invalid={bad("password")} />
            <p className="text-xs text-mute mt-1">{t.account.passwordHint}</p>
          </div>
          {msg(regState) ? <p className="text-danger text-sm" role="alert">{msg(regState)}</p> : null}
          <button disabled={regPending} className="btn btn-solid w-full">{regPending ? t.common.loading : t.account.register}</button>
        </form>
      <p className="mt-6 text-sm text-mute">{t.account.guestNote}</p>
    </div>
  );
}
