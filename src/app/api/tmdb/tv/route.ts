import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { getTvDetails } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isAuthenticatedCookieValue(token))) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const id = Number(request.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });
  try {
    const data = await getTvDetails(id, request.nextUrl.searchParams.get("lang") === "en-US" ? "en-US" : "pt-BR");
    return NextResponse.json({ movie: { tmdbId: data.id, title: data.name, originalTitle: data.original_name, overview: data.overview || null, originalLanguage: data.original_language || null, releaseDate: data.first_air_date || null, posterUrl: data.poster_path ? `https://image.tmdb.org/t/p/w500${data.poster_path}` : null, backdropUrl: data.backdrop_path ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path}` : null, runtime: null, genres: [], voteAverage: data.vote_average ?? null, voteCount: null } });
  } catch (error) { const message = error instanceof Error ? error.message : "TMDB_ERROR"; return NextResponse.json({ error: message }, { status: message === "TMDB_API_KEY_MISSING" ? 503 : 500 }); }
}
