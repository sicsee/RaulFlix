import { NextResponse } from "next/server";
import { getMovieDetails } from "@/lib/tmdb";

const LOGIN_MOVIES = [
  { id: 122906, title: "Questão de Tempo" },
  { id: 378064, title: "A Voz do Silêncio" },
  { id: 38757, title: "Enrolados" },
];

export async function GET() {
  try {
    const posters = await Promise.all(
      LOGIN_MOVIES.map(async ({ id, title }) => {
        const movie = await getMovieDetails(id);
        return { id, title, posterPath: movie.poster_path };
      }),
    );
    return NextResponse.json({ posters }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ posters: [] }, { status: 200 });
  }
}
