import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, verifySessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { MovieEntryStatus } from "@prisma/client";
import { getTvDetails } from "@/lib/tmdb";
import { z } from "zod";

const entrySchema = z.object({ status: z.enum(["WATCHED", "WATCHLIST"]).optional(), rating: z.number().min(0).max(10).nullable().optional(), reviewShort: z.string().max(280).nullable().optional(), watchedDate: z.string().nullable().optional(), isFavorite: z.boolean().optional() }).optional();
const createSchema = z.object({ tmdbId: z.number().int().positive(), mediaType: z.literal("tv").optional(), nicolas: entrySchema, ester: entrySchema, profile: z.enum(["nicolas", "ester"]).optional() });

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const profileSlug = request.nextUrl.searchParams.get("profile") === "ester" ? "ester" : session.profile ?? "nicolas";
  const profile = await prisma.profile.findUnique({ where: { slug: profileSlug } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  const status = request.nextUrl.searchParams.get("status");
  const q = request.nextUrl.searchParams.get("q")?.trim();
  const language = request.nextUrl.searchParams.get("lang") === "en-US" ? "en-US" : "pt-BR";
  const where = {
    entries: {
      some: {
        profileId: profile.id,
        ...(status === "WATCHED" || status === "WATCHLIST" ? { status: status as MovieEntryStatus } : {}),
      },
    },
    ...(q ? { name: { contains: q, mode: "insensitive" as const } } : {}),
  };
  const [series, top10] = await Promise.all([
    prisma.tvSeries.findMany({ where, orderBy: [{ name: "asc" }], select: { id: true, tmdbId: true, name: true, overview: true, posterPath: true, firstAirDate: true, entries: { where: { status: { in: ["WATCHED", "WATCHLIST"] } }, select: { status: true, rating: true, profile: { select: { slug: true, displayName: true, themeColor: true, avatarUrl: true } } } } } }),
    request.nextUrl.searchParams.get("includeTop10") === "true" ? prisma.seriesTop10Item.findMany({ where: { profileId: profile.id }, include: { series: true }, orderBy: { rank: "asc" } }) : Promise.resolve([]),
  ]);
  if (language === "en-US") {
    const localized = await Promise.all(series.map(async (item) => {
      try {
        const details = await getTvDetails(item.tmdbId, language);
        return { ...item, name: details.name || item.name };
      } catch {
        return item;
      }
    }));
    return NextResponse.json({ series: localized, top10 });
  }
  return NextResponse.json({ series, top10 });
}

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  const entries = parsed.data.profile
    ? [{ slug: parsed.data.profile, data: { status: "WATCHLIST" as const } }]
    : (["nicolas", "ester"] as const).flatMap((slug) => parsed.data[slug] ? [{ slug, data: parsed.data[slug]! }] : []);
  if (!entries.length) return NextResponse.json({ error: "PROFILE_REQUIRED" }, { status: 400 });
  for (const entry of entries) if (!(await canEditProfileCookieValue(token, entry.slug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    const details = await getTvDetails(parsed.data.tmdbId);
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
    for (const entry of entries) {
      const profile = await prisma.profile.findUnique({ where: { slug: entry.slug } });
      if (!profile) continue;
      await prisma.seriesEntry.upsert({
        where: { seriesId_profileId: { seriesId: series.id, profileId: profile.id } },
        update: {
          ...(entry.data.status ? { status: entry.data.status } : {}),
          ...(entry.data.rating !== undefined ? { rating: entry.data.rating } : {}),
          ...(entry.data.reviewShort !== undefined ? { reviewShort: entry.data.reviewShort } : {}),
          ...(entry.data.watchedDate !== undefined ? { watchedDate: entry.data.watchedDate ? new Date(entry.data.watchedDate) : null } : {}),
          ...(entry.data.isFavorite !== undefined ? { isFavorite: entry.data.isFavorite } : {}),
        },
        create: { seriesId: series.id, profileId: profile.id, status: entry.data.status ?? "WATCHLIST", rating: entry.data.rating ?? null, reviewShort: entry.data.reviewShort ?? null, watchedDate: entry.data.watchedDate ? new Date(entry.data.watchedDate) : null, isFavorite: entry.data.isFavorite ?? false },
      });
    }
    return NextResponse.json({ series });
  } catch (error) {
    const message = error instanceof Error ? error.message : "TMDB_ERROR";
    return NextResponse.json({ error: message }, { status: message === "TMDB_API_KEY_MISSING" ? 503 : 500 });
  }
}
