import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/constants";
import { verifySessionToken } from "@/lib/auth";
import { verifyPasskeyRegistration } from "@/lib/passkeys";

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  }
  try {
    const body = (await request.json().catch(() => ({}))) as { response?: unknown; label?: string };
    if (!body.response) {
      return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400 });
    }
    const result = await verifyPasskeyRegistration(body.response as any, session.profile, body.label);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PASSKEY_VERIFY_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
