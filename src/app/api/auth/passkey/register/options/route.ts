import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/constants";
import { verifySessionToken } from "@/lib/auth";
import { createPasskeyRegistrationOptions } from "@/lib/passkeys";

export async function POST(_request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  }
  try {
    const options = await createPasskeyRegistrationOptions(session.profile);
    return NextResponse.json({ ok: true, options });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PASSKEY_OPTIONS_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
