import "server-only";
import bcrypt from "bcryptjs";
import { eq, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "@/lib/db";
import { ADMIN_COOKIE, CUSTOMER_COOKIE, readSession } from "@/lib/session";

export const ADMIN_SESSION_SEC = 60 * 60 * 12; // 12 hours
export const CUSTOMER_SESSION_SEC = 60 * 60 * 24 * 30; // 30 days

// Same cost whether the user exists or not, so timing does not reveal accounts.
const DUMMY_HASH = "$2b$12$2HbQffflYszhDdRtgb3UD.vVk2jP2v9aXF1.cVmkJu.gtBTgQBF72";

export const hashPassword = (p: string) => bcrypt.hash(p, 12);

export async function verifyAdminLogin(email: string, password: string) {
  const user = await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.email, email.trim().toLowerCase()) });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  return ok && user ? user : null;
}

export const getAdmin = cache(async () => {
  const s = await readSession((await cookies()).get(ADMIN_COOKIE)?.value, "admin");
  if (!s) return null;
  const user = await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.id, s.id) });
  return user ? { id: user.id, email: user.email, name: user.name, role: user.role } : null;
});

/** Call at the top of every admin page and admin server action. */
export async function requireAdmin(role?: "owner") {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  if (role === "owner" && a.role !== "owner") redirect("/admin?denied=1");
  return a;
}

export async function verifyCustomerLogin(identifier: string, password: string, phoneNormalized: string | null) {
  const id = identifier.trim().toLowerCase();
  const user = await db.query.customers.findFirst({
    where: phoneNormalized ? eq(schema.customers.phone, phoneNormalized) : or(eq(schema.customers.email, id)),
  });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  return ok && user ? user : null;
}

export const getCustomer = cache(async () => {
  const s = await readSession((await cookies()).get(CUSTOMER_COOKIE)?.value, "customer");
  if (!s) return null;
  const c = await db.query.customers.findFirst({ where: eq(schema.customers.id, s.id) });
  return c ? { id: c.id, name: c.name, phone: c.phone, email: c.email } : null;
});
