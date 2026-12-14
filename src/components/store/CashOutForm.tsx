"use client";
import { useActionState, useState } from "react";
import { getDict } from "@/lib/dictionaries";
import { formatEGP, type Locale } from "@/lib/i18n";
import { requestCashOut, type WithdrawState } from "@/server/actions/customer";

export function CashOutForm({ locale, linkId, balance }: { locale: Locale; linkId: number; balance: number }) {
  const t = getDict(locale).account.cashOut;
  const [state, action, pending] = useActionState<WithdrawState, FormData>(requestCashOut, undefined);
  const [method, setMethod] = useState<"wallet" | "instapay">("wallet");
  if (state?.ok) return <p className="mt-3 text-sm font-semibold" role="status">{t.sent(formatEGP(state.amount ?? 0, locale))}</p>;
  return (
    <details className="mt-3 group">
      <summary className="btn btn-ghost list-none cursor-pointer">{t.cta(formatEGP(balance, locale))}</summary>
    <form action={action} className="mt-4 space-y-3 border-t border-line pt-4" data-cash-out>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="linkId" value={linkId} />
      <p className="text-sm">{t.intro(formatEGP(balance, locale))}</p>
      <div className="flex gap-4 text-sm">
        {(["wallet", "instapay"] as const).map((m) => (
          <label key={m} className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="accent-ink" />
            {m === "wallet" ? t.wallet : t.instapay}
          </label>
        ))}
      </div>
      <div>
        <label className="label" htmlFor={`acc-${linkId}`}>{method === "wallet" ? t.walletLabel : t.instapayLabel}</label>
        <input id={`acc-${linkId}`} name="account" required dir="ltr" className="field" placeholder={method === "wallet" ? "010xxxxxxxx" : "name@instapay"} />
      </div>
      {state?.error ? <p className="text-sm text-danger" role="alert">{t.errors[state.error] ?? t.errors.generic}</p> : null}
      <button disabled={pending} className="btn btn-solid w-full">{pending ? "…" : t.submit}</button>
      <p className="text-xs text-mute">{t.note}</p>
    </form>
    </details>
  );
}
