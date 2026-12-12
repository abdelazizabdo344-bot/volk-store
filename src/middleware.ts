import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["ar", "en"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const first = pathname.split("/")[1] ?? "";
  if (LOCALES.includes(first)) return NextResponse.next();

  const preferred = req.cookies.get("volk_locale")?.value;
  const locale = preferred && LOCALES.includes(preferred) ? preferred : "ar";
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except admin, API, Next internals and files with an extension
  matcher: ["/((?!admin|api|_next|uploads|favicon|robots|sitemap|.*\\..*).*)"],
};
