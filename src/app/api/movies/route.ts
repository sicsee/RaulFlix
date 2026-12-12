import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue, verifySessionToken, isAdminSession } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { listMovies, getOrCreateMovieByTmdbId } from "@/server/movies";
import { z } from "zod";

const profileEntrySchema = z
  .object({
    status: z.enum(["WATCHED", "WATCHLIST"]).optional(),
    watchedDate: z.string().nullable().optional(),
    rating: z.number().min(0).max(10).nullable().optional(),
    reviewShort: z.string().max(280).nullable().optional(),
    isFavorite: z.boolean().optional(),
    isTop10: z.boolean().optional(),
    top10Rank: z.number().int().min(1).max(10).nullable().optional(),
    priority: z.enum(["HIGH", "MEDIUM", "LOW"]).nullable().optional(),
  })
  .optional();

const createMovieSchema = z.object({
  tmdbId: z.number().int().positive(),
  nicolas: profileEntrySchema,
  ester: profileEntrySchema,
  initialTags: z.array(z.string().min(1).max(40)).max(20).optional(),
});

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || undefined;
  const genre = searchParams.get("genre") || undefined;
  const tag = searchParams.get("tag") || undefined;
  const rawStatus = (searchParams.get("status") || "ALL").toUpperCase();
  const status = rawStatus === "WATCHED" || rawStatus === "WATCHLIST" ? rawStatus : "ALL";
  const rawFav = searchParams.get("favoritedBy");
  const favoritedBy = rawFav === "nicolas" || rawFav === "ester" ? rawFav : undefined;
  const rawWatchedBy = searchParams.get("watchedBy");
  const watchedBy = rawWatchedBy === "nicolas" || rawWatchedBy === "ester" ? rawWatchedBy : undefined;
  const sort = (searchParams.get("sort") as any) || "recent";
  const page = Number(searchParams.get("page") || "1");
  const pageSize = Number(searchParams.get("pageSize") || "24");

  const data = await listMovies({ q, genre, tag, status, watchedBy, favoritedBy, sort, page, pageSize });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createMovieSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_BODY", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const { tmdbId } = parsed.data;
    const { nicolas, ester, initialTags } = isAdminSession(session)
      ? parsed.data
      : session.profile === "ester"
        ? { ester: parsed.data.ester, nicolas: undefined, initialTags: undefined }
        : { nicolas: parsed.data.nicolas, ester: undefined, initialTags: undefined };
    const movie = await getOrCreateMovieByTmdbId(tmdbId, {
      nicolas: nicolas?.status ? { ...nicolas, status: nicolas.status } : undefined,
      ester: ester?.status ? { ...ester, status: ester.status } : undefined,
      initialTags,
    });
    return NextResponse.json({ movie });
  } catch (err) {
    const message = err instanceof Error ? err.message : "TMDB_ERROR";
    const status = message === "TMDB_API_KEY_MISSING" ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
