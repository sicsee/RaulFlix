import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { getMovieDetails } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  const lang = searchParams.get("lang") === "en-US" ? "en-US" : "pt-BR";
  if (!Number.isFinite(id) || id <= 0) {
    return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });
  }

  try {
    const data = await getMovieDetails(id, lang);
    const movie = {
      tmdbId: data.id,
      title: data.title || data.original_title,
      originalTitle: data.original_title || data.title,
      overview: data.overview || null,
      originalLanguage: data.original_language || null,
      releaseDate: data.release_date || null,
      posterUrl: data.poster_path ? `https://image.tmdb.org/t/p/w500${data.poster_path}` : null,
      backdropUrl: data.backdrop_path ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path}` : null,
      runtime: data.runtime ?? null,
      genres: (data.genres || []).map((g) => g.name),
      voteAverage: data.vote_average ?? null,
      voteCount: data.vote_count ?? null,
    };
    return NextResponse.json({ movie });
  } catch (err) {
    const message = err instanceof Error ? err.message : "TMDB_ERROR";
    const status = message === "TMDB_API_KEY_MISSING" ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
