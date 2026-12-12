import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (32+ characters)");
  return new TextEncoder().encode(s);
};

export const ADMIN_COOKIE = "volk_admin";
export const CUSTOMER_COOKIE = "volk_customer";

type Payload = { sub: string; kind: "admin" | "customer"; role?: string };

export async function signSession(p: Payload, maxAgeSec: number) {
  return new SignJWT({ kind: p.kind, role: p.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSec}s`)
    .sign(secret());
}

export async function readSession(token: string | undefined, kind: Payload["kind"]) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.kind !== kind || !payload.sub) return null;
    return { id: Number(payload.sub), role: payload.role as string | undefined };
  } catch {
    return null;
  }
}

export async function setSessionCookie(name: string, token: string, maxAgeSec: number) {
  (await cookies()).set(name, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSec,
  });
}

export async function clearSessionCookie(name: string) {
  (await cookies()).delete(name);
}
