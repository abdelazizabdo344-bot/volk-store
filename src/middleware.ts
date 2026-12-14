import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["ar", "en"];

/**
 * Product links look like /ar/product/hoodie?r=CODE. The last link opened wins. The cookie keeps the time it was
 * opened; the owner's "referral window" setting is checked when the order is placed, not here.
 */
function keepReferral(req: NextRequest, res: NextResponse) {
  const r = req.nextUrl.searchParams.get("r");
  const code = r ? r.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16) : "";
  // 400 days is the longest browsers keep a cookie.
  if (code) res.cookies.set("volk_r", `${code}.${Date.now()}`, { maxAge: 60 * 60 * 24 * 400, path: "/", sameSite: "lax", httpOnly: true });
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
