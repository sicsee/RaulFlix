import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";
import { verifySessionToken } from "@/lib/session";

const PUBLIC_API_PATHS = ["/api/auth/login", "/api/auth/passkey/login", "/api/auth/session"];

function isPublicApiPath(pathname: string) {
  return PUBLIC_API_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function isPublicAssetPath(pathname: string) {
  if (pathname.startsWith("/_next")) return true;
  if (pathname === "/favicon.ico") return true;
  if (/\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|txt|xml|webmanifest)$/i.test(pathname)) return true;
  return false;
}

function sanitizeNext(value: string | null): string {
  if (!value || !value.startsWith("/")) return "/";
  if (value.startsWith("//")) return "/";
  return value;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Always allow Next internals/static assets.
  if (isPublicAssetPath(pathname)) {
    return NextResponse.next();
  }

  // Public auth endpoints must remain reachable without a session.
  if (isPublicApiPath(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  let session = null;
  try {
    session = await verifySessionToken(token);
  } catch {
    // Fail closed: treat verification errors as unauthenticated.
    session = null;
  }

  // Login page: redirect authenticated users away, allow anonymous users through.
  if (pathname === "/login") {
    if (session) {
      const next = sanitizeNext(request.nextUrl.searchParams.get("next"));
      return NextResponse.redirect(new URL(next, request.url));
    }
    return NextResponse.next();
  }

  if (session) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const url = new URL("/login", request.url);
  const next = sanitizeNext(`${pathname}${search || ""}`);
  url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
