import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { searchTv } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isAuthenticatedCookieValue(token))) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const q = request.nextUrl.searchParams.get("q") || "";
  const lang = request.nextUrl.searchParams.get("lang") === "en-US" ? "en-US" : "pt-BR";
  try { return NextResponse.json(await searchTv(q, 1, lang)); }
  catch (error) {
    const message = error instanceof Error ? error.message : "TMDB_ERROR";
    return NextResponse.json({ error: message }, { status: message === "TMDB_API_KEY_MISSING" ? 503 : 500 });
  }
}
