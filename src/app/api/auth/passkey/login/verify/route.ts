import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, isHttpsRequest, sessionCookieOptions } from "@/lib/auth";
import { verifyPasskeyLogin } from "@/lib/passkeys";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { response?: unknown; id?: unknown };
    const authResponse = body.response ?? (body.id ? body : null);
    if (!authResponse) {
      return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400 });
    }
    const result = await verifyPasskeyLogin(authResponse as any);
    if (!result.verified) {
      return NextResponse.json({ ok: false, error: "NOT_VERIFIED" }, { status: 401 });
    }

    const token = await createSessionToken(result.profileSlug);
    const res = NextResponse.json({ ok: true });
    const opts = sessionCookieOptions(isHttpsRequest(request));
    res.cookies.set(opts.name, token, opts);
    return res;
  } catch (error) {
    const message = error instanceof Error ? error.message : "PASSKEY_LOGIN_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
