import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { getProfileBySlug, getProfileImage, isProxyableAvatarUrl } from "@/server/profiles";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isAuthenticatedCookieValue(token))) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const { slug } = await context.params;
  const asset = request.nextUrl.searchParams.get("asset");
  if ((slug !== "nicolas" && slug !== "ester") || asset !== "avatar") {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const bytes = await getProfileImage(slug);
  if (bytes) {
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, max-age=3600, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const profile = await getProfileBySlug(slug);
  if (!profile?.avatarUrl || !isProxyableAvatarUrl(profile.avatarUrl)) {
    return NextResponse.json({ error: "IMAGE_NOT_FOUND" }, { status: 404 });
  }

  try {
    let imageUrl = profile.avatarUrl;
    let imageResponse: Response | null = null;
    for (let redirects = 0; redirects <= 3; redirects += 1) {
      imageResponse = await fetch(imageUrl, { redirect: "manual", signal: AbortSignal.timeout(8000) });
      if (imageResponse.status < 300 || imageResponse.status >= 400) break;
      const location = imageResponse.headers.get("location");
      if (!location || redirects === 3) return NextResponse.json({ error: "IMAGE_UNAVAILABLE" }, { status: 502 });
      const nextUrl = new URL(location, imageUrl).toString();
      if (!isProxyableAvatarUrl(nextUrl)) return NextResponse.json({ error: "IMAGE_UNAVAILABLE" }, { status: 502 });
      imageUrl = nextUrl;
    }
    const contentType = imageResponse?.headers.get("content-type") ?? "";
    const contentLength = Number(imageResponse?.headers.get("content-length") ?? 0);
    if (!imageResponse?.ok || !contentType.startsWith("image/") || contentLength > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "IMAGE_UNAVAILABLE" }, { status: 502 });
    }
    const imageBytes = await imageResponse.arrayBuffer();
    if (imageBytes.byteLength > 15 * 1024 * 1024) return NextResponse.json({ error: "IMAGE_TOO_LARGE" }, { status: 413 });
    return new Response(imageBytes, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "IMAGE_UNAVAILABLE" }, { status: 502 });
  }
}
