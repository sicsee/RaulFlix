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
  if (typeof body?.displayName === "string" && body.displayName.length > 60) {
    return NextResponse.json({ error: "PROFILE_NAME_TOO_LONG" }, { status: 400 });
  }
  if (typeof body?.bio === "string" && body.bio.length > 240) {
    return NextResponse.json({ error: "PROFILE_BIO_TOO_LONG" }, { status: 400 });
  }
  const isImageUrl = (value: unknown) => {
    if (value === null || value === "") return true;
    if (typeof value !== "string" || value.length > 500) return false;
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  };
  if (!isImageUrl(body?.avatarUrl) || !isImageUrl(body?.bannerUrl)) {
    return NextResponse.json({ error: "INVALID_IMAGE_URL" }, { status: 400 });
  }
  const profile = await updateProfile(slug, {
    displayName: typeof body?.displayName === "string" ? body.displayName : undefined,
    bio: typeof body?.bio === "string" ? body.bio : body?.bio === null ? null : undefined,
    avatarUrl: typeof body?.avatarUrl === "string" ? body.avatarUrl : body?.avatarUrl === null ? null : undefined,
    bannerUrl: typeof body?.bannerUrl === "string" ? body.bannerUrl : body?.bannerUrl === null ? null : undefined,
  });

  return NextResponse.json({ profile });
}
