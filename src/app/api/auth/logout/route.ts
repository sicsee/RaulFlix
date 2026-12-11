import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookieOptions, isHttpsRequest } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const res = NextResponse.json({ ok: true });
  const opts = clearSessionCookieOptions(isHttpsRequest(request));
  res.cookies.set(opts.name, "", opts);
  return res;
}

export async function GET(request: NextRequest) {
  const res = NextResponse.redirect(new URL("/login", request.url));
  const opts = clearSessionCookieOptions(isHttpsRequest(request));
  res.cookies.set(opts.name, "", opts);
  return res;
}
