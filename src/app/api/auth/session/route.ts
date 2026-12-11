import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/constants";
import { verifySessionToken } from "@/lib/auth";
import { hasPasskeys } from "@/lib/passkeys";

export async function GET() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  const passkeysConfigured = await hasPasskeys().catch(() => false);
  return NextResponse.json({
    ok: true,
    authenticated: Boolean(session),
    passkeysConfigured,
  });
}
