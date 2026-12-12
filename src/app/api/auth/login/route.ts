import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, isHttpsRequest, sessionCookieOptions, verifyPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { password?: string; profile?: "nicolas" | "ester" };
    const password = typeof body.password === "string" ? body.password : "";
    const profile = body.profile === "ester" ? "ester" : "nicolas";

    if (!password) {
      return NextResponse.json({ ok: false, error: "PASSWORD_REQUIRED" }, { status: 400 });
    }

    const valid = verifyPassword(password, profile);
    if (!valid) {
      return NextResponse.json({ ok: false, error: "INVALID_PASSWORD" }, { status: 401 });
    }

    const token = await createSessionToken(profile);
    const res = NextResponse.json({ ok: true });
    const opts = sessionCookieOptions(isHttpsRequest(request));
    res.cookies.set(opts.name, token, opts);
    return res;
  } catch (error) {
    const message = error instanceof Error ? error.message : "LOGIN_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
