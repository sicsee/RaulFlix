import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { updateProfile } from "@/server/profiles";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { slug } = await context.params;
  if (slug !== "nicolas" && slug !== "ester") {
    return NextResponse.json({ error: "INVALID_PROFILE" }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const profile = await updateProfile(slug, {
    displayName: typeof body?.displayName === "string" ? body.displayName : undefined,
    bio: typeof body?.bio === "string" ? body.bio : body?.bio === null ? null : undefined,
    avatarUrl: typeof body?.avatarUrl === "string" ? body.avatarUrl : body?.avatarUrl === null ? null : undefined,
  });

  return NextResponse.json({ profile });
}
