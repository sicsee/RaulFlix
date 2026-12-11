import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { getProfileAssetFlags, updateProfile } from "@/server/profiles";

function parseImageData(value: unknown): Buffer | null | undefined | false {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string") return false;
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length === 0 || bytes.length > 1_500_000 || bytes.toString("base64") !== match[1]) return false;
  return bytes;
}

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

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 4_500_000) {
    return NextResponse.json({ error: "PROFILE_IMAGE_TOO_LARGE" }, { status: 413 });
  }
  const body = await request.json().catch(() => ({}));
  if (typeof body?.displayName === "string" && body.displayName.length > 60) {
    return NextResponse.json({ error: "PROFILE_NAME_TOO_LONG" }, { status: 400 });
  }
  if (typeof body?.bio === "string" && body.bio.length > 240) {
    return NextResponse.json({ error: "PROFILE_BIO_TOO_LONG" }, { status: 400 });
  }
  const isImageUrl = (value: unknown) => {
    if (value === undefined) return true;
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
  const avatarData = parseImageData(body?.avatarData);
  const bannerData = parseImageData(body?.bannerData);
  if (avatarData === false || bannerData === false || !isImageUrl(body?.avatarUrl) || !isImageUrl(body?.bannerUrl)) {
    return NextResponse.json({ error: "INVALID_IMAGE_URL" }, { status: 400 });
  }
  const profile = await updateProfile(slug, {
    displayName: typeof body?.displayName === "string" ? body.displayName : undefined,
    bio: typeof body?.bio === "string" ? body.bio : body?.bio === null ? null : undefined,
    avatarUrl:
      avatarData !== undefined
        ? avatarData === null
          ? typeof body?.avatarUrl === "string" ? body.avatarUrl : null
          : null
        : typeof body?.avatarUrl === "string" ? body.avatarUrl : body?.avatarUrl === null ? null : undefined,
    avatarData,
    bannerUrl:
      bannerData !== undefined
        ? bannerData === null
          ? typeof body?.bannerUrl === "string" ? body.bannerUrl : null
          : null
        : typeof body?.bannerUrl === "string" ? body.bannerUrl : body?.bannerUrl === null ? null : undefined,
    bannerData,
  });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  const imageFlags = (await getProfileAssetFlags(slug)).get(slug);

  return NextResponse.json({
    profile: {
      slug: profile.slug,
      displayName: profile.displayName,
      bio: profile.bio,
      avatarUrl: profile.avatarUrl,
      bannerUrl: profile.bannerUrl,
      hasAvatar: Boolean(imageFlags?.hasAvatar || profile.avatarUrl),
      hasBanner: Boolean(imageFlags?.hasBanner || profile.bannerUrl),
      updatedAt: profile.updatedAt,
    },
  });
}
