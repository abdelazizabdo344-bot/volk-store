"use client";
import { useActionState } from "react";
import { adminLogin, type FormState } from "@/server/actions/admin";
import { FormMessage, SaveButton } from "./FormBits";

export function LoginForm() {
  const [state, action] = useActionState<FormState, FormData>(adminLogin, undefined);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label className="label" htmlFor="email">الإيميل</label>
        <input id="email" name="email" type="email" required autoComplete="username" className="field" dir="ltr" />
      </div>
      <div>
        <label className="label" htmlFor="password">كلمة السر</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="field" dir="ltr" />
      </div>
      <FormMessage state={state} />
      <SaveButton label="دخول" className="w-full" />
    </form>
  );
}
