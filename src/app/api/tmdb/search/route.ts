import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { searchMovies } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const page = Number(searchParams.get("page") || "1");
  const year = searchParams.get("year") || undefined;
  const lang = (searchParams.get("lang") || "pt-BR") as "pt-BR" | "en-US";

  if (!q.trim()) return NextResponse.json({ results: [], page: 1, total_pages: 0, total_results: 0 });

  try {
    const data = await searchMovies(q, page, year, lang);
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "TMDB_ERROR";
    const status = message === "TMDB_API_KEY_MISSING" ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
