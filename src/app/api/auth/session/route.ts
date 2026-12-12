import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/constants";
import { verifySessionToken } from "@/lib/auth";
import { hasPasskeys } from "@/lib/passkeys";

export async function GET(request: NextRequest) {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  const requestedProfile = request.nextUrl.searchParams.get("profile");
  const passkeyProfile = requestedProfile === "ester" ? "ester" : requestedProfile === "nicolas" ? "nicolas" : session?.profile ?? "nicolas";
  const passkeysConfigured = await hasPasskeys(passkeyProfile).catch(() => false);
  return NextResponse.json({
    ok: true,
    authenticated: Boolean(session),
    profile: session?.profile ?? null,
    role: session?.role ?? null,
    passkeysConfigured,
  });
}
