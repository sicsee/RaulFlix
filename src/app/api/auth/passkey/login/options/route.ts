import { NextResponse } from "next/server";
import { createPasskeyLoginOptions } from "@/lib/passkeys";

export async function POST() {
  try {
    const options = await createPasskeyLoginOptions();
    return NextResponse.json({ ok: true, options });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PASSKEY_OPTIONS_FAILED";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
