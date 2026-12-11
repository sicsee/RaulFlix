import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { getDiscoverMovies, isTmdbConfigured, type TmdbDiscoverKind } from "@/lib/tmdb";
import { getPersonalizedDiscoverMovies } from "@/lib/tmdb";
import { getMovieRecommendationSignals } from "@/server/movies";

const KINDS: TmdbDiscoverKind[] = ["trending", "popular", "top_rated", "recommendations"];

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isAuthenticatedCookieValue(token))) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  if (!isTmdbConfigured()) {
    return NextResponse.json({ error: "TMDB_API_KEY_MISSING" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") as TmdbDiscoverKind;
  if (!KINDS.includes(kind)) {
    return NextResponse.json({ error: "INVALID_KIND" }, { status: 400 });
  }
  const requestedPage = Number(searchParams.get("page") || "1");
  const page = Math.max(1, Math.min(Number.isFinite(requestedPage) ? requestedPage : 1, 40));
  const lang = searchParams.get("lang") === "en-US" ? "en-US" : "pt-BR";

  try {
    const signals = kind === "recommendations" ? await getMovieRecommendationSignals() : null;
    const saved = new Set(signals?.movieIds ?? []);
    const seen = new Set<number>();
    const collected: Awaited<ReturnType<typeof getDiscoverMovies>>["results"] = [];
    const start = (page - 1) * 10;
    const end = start + 10;
    let sourcePages = 20;

    for (let sourcePage = 1; sourcePage <= sourcePages && collected.length <= end; sourcePage += 1) {
      const data = kind === "recommendations"
        ? await getPersonalizedDiscoverMovies(signals?.genreIds ?? [], sourcePage, lang)
        : await getDiscoverMovies(kind, sourcePage, lang);
      sourcePages = Math.max(1, Math.min(data.total_pages || 1, 20));

      for (const movie of data.results) {
        if (saved.has(movie.id) || seen.has(movie.id)) continue;
        seen.add(movie.id);
        collected.push(movie);
      }
    }

    const movies = collected.slice(start, end);
    const hasMore = collected.length > end;
    const headers = kind === "recommendations"
      ? { "Cache-Control": "private, max-age=300" }
      : { "Cache-Control": "public, max-age=1800" };
    return NextResponse.json({ movies, page, hasMore }, { headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "TMDB_ERROR";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
