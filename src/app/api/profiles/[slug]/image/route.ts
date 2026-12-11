import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { getProfileImage } from "@/server/profiles";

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
  if ((slug !== "nicolas" && slug !== "ester") || (asset !== "avatar" && asset !== "banner")) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const bytes = await getProfileImage(slug, asset);
  if (!bytes) return NextResponse.json({ error: "IMAGE_NOT_FOUND" }, { status: 404 });

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=3600, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
