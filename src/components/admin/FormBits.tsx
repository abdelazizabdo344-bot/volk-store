"use client";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/server/actions/admin";

export function SaveButton({ label = "حفظ", className = "" }: { label?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`btn btn-solid ${className}`}>
      {pending ? "بيحفظ…" : label}
    </button>
  );
}

export function FormMessage({ state, okText = "اتحفظ" }: { state: FormState; okText?: string }) {
  if (state?.error) return <p role="alert" className="text-sm text-danger">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-sm font-semibold">✓ {okText}</p>;
  return null;
}

export function AField({ label, name, defaultValue, type = "text", dir, hint, required, ...rest }: { label: string; name: string; defaultValue?: string | number | null; type?: string; dir?: "ltr" | "rtl"; hint?: string; required?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} {...(rest.value === undefined ? { defaultValue: defaultValue ?? "" } : {})} dir={dir} required={required} className="field" {...rest} />
      {hint ? <p className="mt-1 text-xs text-mute">{hint}</p> : null}
    </div>
  );
}

export function ATextarea({ label, name, defaultValue, rows = 4, dir }: { label: string; name: string; defaultValue?: string | null; rows?: number; dir?: "ltr" | "rtl" }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <textarea id={name} name={name} rows={rows} defaultValue={defaultValue ?? ""} dir={dir} className="field h-auto py-3" />
    </div>
  );
}
