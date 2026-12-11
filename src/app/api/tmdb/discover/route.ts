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
  const tmdbPage = Math.ceil(page / 2);
  const offset = ((page - 1) % 2) * 10;
  const id = Number(searchParams.get("id") || "0");
  const lang = searchParams.get("lang") === "en-US" ? "en-US" : "pt-BR";

  try {
    if (kind === "recommendations") {
      const signals = await getMovieRecommendationSignals();
      const data = await getPersonalizedDiscoverMovies(signals.genreIds, tmdbPage, lang);
      const saved = new Set(signals.movieIds);
      const movies = data.results.filter((movie) => !saved.has(movie.id)).slice(offset, offset + 10);
      const totalPages = Math.max(1, Math.min(data.total_pages || 1, 20) * 2);
      return NextResponse.json({ movies, page, totalPages }, { headers: { "Cache-Control": "private, max-age=300" } });
    }

    const data = await getDiscoverMovies(kind, tmdbPage, lang, id || undefined);
    const movies = data.results.slice(offset, offset + 10);
    const totalPages = Math.max(1, Math.min(data.total_pages || 1, 20) * 2);
    return NextResponse.json({ movies, page, totalPages }, { headers: { "Cache-Control": "public, max-age=1800" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "TMDB_ERROR";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
