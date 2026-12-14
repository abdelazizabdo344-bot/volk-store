"use server";
import { eq, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { isLocale } from "@/lib/i18n";
import { normalizeEgPhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { CUSTOMER_COOKIE, clearSessionCookie, setSessionCookie, signSession } from "@/lib/session";
import { CUSTOMER_SESSION_SEC, hashPassword, verifyCustomerLogin } from "@/server/auth";

export type AuthState = { error?: "invalid" | "exists" | "rate" | "fields"; fields?: string[] } | undefined;

const loc = (v: FormDataEntryValue | null) => (typeof v === "string" && isLocale(v) ? v : "ar");
/** Where to go after signing in. Only our own account page (e.g. to finish taking a product link). */
const after = (fd: FormData) => {
  const next = String(fd.get("next") ?? "");
  return /^\/(ar|en)\/account\?take=\d{1,9}$/.test(next) ? next : `/${loc(fd.get("locale"))}/account`;
};

async function startSession(id: number) {
  await setSessionCookie(CUSTOMER_COOKIE, await signSession({ sub: String(id), kind: "customer" }, CUSTOMER_SESSION_SEC), CUSTOMER_SESSION_SEC);
}

export async function loginCustomer(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!(await rateLimit("cust-login", 10, 10 * 60_000))) return { error: "rate" };
  const identifier = String(fd.get("identifier") ?? "").slice(0, 120);
  const password = String(fd.get("password") ?? "").slice(0, 200);
  if (!identifier || !password) return { error: "fields" };
  const user = await verifyCustomerLogin(identifier, password, normalizeEgPhone(identifier));
  if (!user) return { error: "invalid" };
  await startSession(user.id);
  redirect(after(fd));
}

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(20),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email().max(120)]),
  password: z.string().min(8).max(200),
});

export async function registerCustomer(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!(await rateLimit("cust-register", 5, 10 * 60_000))) return { error: "rate" };
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  const phone = parsed.success ? normalizeEgPhone(parsed.data.phone) : null;
  if (!parsed.success || !phone) {
    const fields = parsed.success ? ["phone"] : [...new Set(parsed.error.issues.map((i) => String(i.path[0])))];
    if (parsed.success === false && !normalizeEgPhone(String(fd.get("phone") ?? ""))) fields.push("phone");
    return { error: "fields", fields };
  }
  const email = parsed.data.email || null;
  const clash = await db.query.customers.findFirst({
    where: email ? or(eq(schema.customers.phone, phone), eq(schema.customers.email, email)) : eq(schema.customers.phone, phone),
  });
  if (clash) return { error: "exists" };
  const [c] = await db
    .insert(schema.customers)
    .values({ name: parsed.data.name, phone, email, passwordHash: await hashPassword(parsed.data.password) })
    .returning({ id: schema.customers.id });
  await startSession(c.id);
  redirect(after(fd));
}

export async function logoutCustomer(fd: FormData) {
  await clearSessionCookie(CUSTOMER_COOKIE);
  redirect(`/${loc(fd.get("locale"))}/account`);
}

export type WithdrawState = { ok?: true; amount?: number; error?: string } | undefined;

/** "Cash out my credit" on one product link, to a mobile wallet or InstaPay. */
export async function requestCashOut(_: WithdrawState, fd: FormData): Promise<WithdrawState> {
  if (!(await rateLimit("cash-out", 5, 10 * 60_000))) return { error: "rate" };
  const { getCustomer } = await import("@/server/auth");
  const me = await getCustomer();
  if (!me) return { error: "not_yours" };
  const { requestWithdrawal } = await import("@/server/product-referrals");
  const method = fd.get("method") === "instapay" ? "instapay" : "wallet";
  const r = await requestWithdrawal(me.id, Number(fd.get("linkId")), method, String(fd.get("account") ?? "").slice(0, 60));
  if (!r.ok) return { error: r.error };
  const { revalidatePath } = await import("next/cache");
  revalidatePath(`/${loc(fd.get("locale"))}/account`);
  return { ok: true, amount: r.amount };
}
