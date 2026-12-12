import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { clampRating } from "@/lib/utils";

function normalizeStatus(value: unknown): "WATCHED" | "WATCHLIST" {
  return value === "WATCHLIST" ? "WATCHLIST" : "WATCHED";
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { id: movieId } = await context.params;
  try {
    const body = (await request.json()) as {
      profileSlug?: "nicolas" | "ester";
      status?: "WATCHED" | "WATCHLIST";
      rating?: number | string | null;
      reviewShort?: string | null;
      reviewLong?: string | null;
      reviewText?: string | null;
      watchedDate?: string | null;
      isFavorite?: boolean;
    };

    if (body.profileSlug !== "nicolas" && body.profileSlug !== "ester") {
      return NextResponse.json({ error: "INVALID_PROFILE" }, { status: 400 });
    }
    if (!(await canEditProfileCookieValue(token, body.profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

    const profile = await prisma.profile.findUnique({ where: { slug: body.profileSlug } });
    if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });

    const movie = await prisma.movie.findUnique({ where: { id: movieId }, select: { id: true } });
    if (!movie) return NextResponse.json({ error: "MOVIE_NOT_FOUND" }, { status: 404 });

    const status = normalizeStatus(body.status);
    const rating = clampRating(body.rating ?? null);
    const watchedDate = parseDate(body.watchedDate ?? null);
    const reviewShort = typeof body.reviewShort === "string" ? (body.reviewShort.trim() || null) : (typeof body.reviewText === "string" ? (body.reviewText.trim() || null) : null);
    const reviewLong = typeof body.reviewLong === "string" ? (body.reviewLong.trim() || null) : null;

    const data = {
      status,
      rating: rating === null ? null : rating,
      watchedDate: status === "WATCHED" ? watchedDate : null,
      reviewShort,
      reviewLong,
      ...(typeof body.isFavorite === "boolean" ? { isFavorite: body.isFavorite } : {}),
    };

    const entry = await prisma.movieEntry.upsert({
      where: { movieId_profileId: { movieId, profileId: profile.id } },
      update: data,
      create: {
        movieId,
        profileId: profile.id,
        isFavorite: typeof body.isFavorite === "boolean" ? body.isFavorite : false,
        ...data,
      },
      include: { profile: true },
    });

    return NextResponse.json({
      ok: true,
      entry: {
        ...entry,
        rating: entry.rating === null ? null : Number(entry.rating),
        watchedDate: entry.watchedDate ? entry.watchedDate.toISOString() : null,
        createdAt: entry.createdAt.toISOString(),
        updatedAt: entry.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { id: movieId } = await context.params;
  const profileSlug = request.nextUrl.searchParams.get("profile");
  if (profileSlug !== "nicolas" && profileSlug !== "ester") {
    return NextResponse.json({ error: "INVALID_PROFILE" }, { status: 400 });
  }
  if (!(await canEditProfileCookieValue(token, profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    const profile = await prisma.profile.findUnique({ where: { slug: profileSlug } });
    if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
    await prisma.$transaction([
      prisma.movieEntry.deleteMany({ where: { movieId, profileId: profile.id } }),
      prisma.top10Item.deleteMany({ where: { movieId, profileId: profile.id } }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
