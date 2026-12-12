import { NextRequest, NextResponse } from "next/server";
import { createPasskeyLoginOptions } from "@/lib/passkeys";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({})) as { profile?: string };
    const profile = body.profile === "ester" ? "ester" : body.profile === "nicolas" ? "nicolas" : null;
    if (!profile) return NextResponse.json({ ok: false, error: "INVALID_PROFILE" }, { status: 400 });
    const options = await createPasskeyLoginOptions(profile);
    return NextResponse.json({ ok: true, options });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PASSKEY_OPTIONS_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: message === "PASSKEY_NOT_CONFIGURED" ? 404 : 500 });
  }
}
