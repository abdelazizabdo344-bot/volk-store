import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["ar", "en"];

/** Shared links look like volk.../?ref=VKXXXXX. The code is kept for 30 days and filled in at checkout. */
function keepReferral(req: NextRequest, res: NextResponse) {
  const ref = req.nextUrl.searchParams.get("ref");
  const code = ref ? ref.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32) : "";
  if (code) res.cookies.set("volk_ref", code, { maxAge: 60 * 60 * 24 * 30, path: "/", sameSite: "lax", httpOnly: true });
  return res;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const first = pathname.split("/")[1] ?? "";
  if (LOCALES.includes(first)) return keepReferral(req, NextResponse.next());

  const preferred = req.cookies.get("volk_locale")?.value;
  const locale = preferred && LOCALES.includes(preferred) ? preferred : "ar";
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return keepReferral(req, NextResponse.redirect(url));
}

export const config = {
  // Everything except admin, API, Next internals and files with an extension
  matcher: ["/((?!admin|api|_next|uploads|favicon|robots|sitemap|.*\\..*).*)"],
};
