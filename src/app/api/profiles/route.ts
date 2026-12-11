import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { getProfileAssetFlags, listProfiles } from "@/server/profiles";

export async function GET() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const profiles = await listProfiles();
  const imageFlags = await getProfileAssetFlags();
  return NextResponse.json({
    profiles: profiles.map((profile) => ({
      ...profile,
      avatarUrl: imageFlags.get(profile.slug)?.hasAvatar
        ? `/api/profiles/${profile.slug}/image?asset=avatar&v=${profile.updatedAt.getTime()}`
        : profile.avatarUrl,
      bannerUrl: imageFlags.get(profile.slug)?.hasBanner
        ? `/api/profiles/${profile.slug}/image?asset=banner&v=${profile.updatedAt.getTime()}`
        : profile.bannerUrl,
    })),
  });
}
