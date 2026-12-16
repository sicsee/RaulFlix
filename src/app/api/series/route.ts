import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, verifySessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { getTvDetails } from "@/lib/tmdb";
import { z } from "zod";

const createSchema = z.object({ tmdbId: z.number().int().positive(), profile: z.enum(["nicolas", "ester"]) });

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const profileSlug = request.nextUrl.searchParams.get("profile") === "ester" ? "ester" : session.profile ?? "nicolas";
  const profile = await prisma.profile.findUnique({ where: { slug: profileSlug } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  const [series, top10] = await Promise.all([
    prisma.tvSeries.findMany({ orderBy: [{ name: "asc" }], include: { entries: { include: { profile: true } }, top10: { where: { profileId: profile.id }, select: { rank: true } } } }),
    prisma.seriesTop10Item.findMany({ where: { profileId: profile.id }, include: { series: true }, orderBy: { rank: "asc" } }),
  ]);
  return NextResponse.json({ series, top10 });
}

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  if (!(await canEditProfileCookieValue(token, parsed.data.profile))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    const details = await getTvDetails(parsed.data.tmdbId);
    const profile = await prisma.profile.findUnique({ where: { slug: parsed.data.profile } });
    if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
    const series = await prisma.tvSeries.upsert({
      where: { tmdbId: details.id },
      update: {},
      create: {
        tmdbId: details.id, name: details.name || details.original_name,
        originalName: details.original_name || null, overview: details.overview || null,
        posterPath: details.poster_path || null, backdropPath: details.backdrop_path || null,
        firstAirDate: details.first_air_date ? new Date(details.first_air_date) : null,
        numberOfSeasons: details.number_of_seasons ?? null, originalLanguage: details.original_language || null,
        voteAverageTmdb: typeof details.vote_average === "number" ? details.vote_average : null,
      },
    });
    await prisma.seriesEntry.upsert({
      where: { seriesId_profileId: { seriesId: series.id, profileId: profile.id } },
      update: {}, create: { seriesId: series.id, profileId: profile.id, status: "WATCHLIST" },
    });
    return NextResponse.json({ series });
  } catch (error) {
    const message = error instanceof Error ? error.message : "TMDB_ERROR";
    return NextResponse.json({ error: message }, { status: message === "TMDB_API_KEY_MISSING" ? 503 : 500 });
  }
}
