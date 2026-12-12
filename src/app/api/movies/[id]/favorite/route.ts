import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { toggleFavorite } from "@/server/movies";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const body = await request.json().catch(() => ({}));
    let profileSlug = body?.profileSlug as string | undefined;
    if (!profileSlug && body?.profileId) {
      const p = await prisma.profile.findUnique({ where: { id: String(body.profileId) } });
      profileSlug = p?.slug;
    }
    if (profileSlug !== "nicolas" && profileSlug !== "ester") {
      return NextResponse.json({ error: "INVALID_PROFILE" }, { status: 400 });
    }
    if (!(await canEditProfileCookieValue(token, profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

    // Toggle if favorite not explicitly provided
    let desired: boolean;
    if (typeof body?.favorite === "boolean") {
      desired = body.favorite;
    } else {
      const profile = await prisma.profile.findUnique({ where: { slug: profileSlug } });
      const existing = profile
        ? await prisma.movieEntry.findUnique({ where: { movieId_profileId: { movieId: id, profileId: profile.id } } })
        : null;
      desired = !existing?.isFavorite;
    }

    const result = await toggleFavorite({
      movieId: id,
      profile: profileSlug as "nicolas" | "ester",
      desired,
    });
    return NextResponse.json({ ok: true, isFavorite: desired, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
