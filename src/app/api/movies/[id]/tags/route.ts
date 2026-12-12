import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAdminCookieValue, isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { setMovieTags } from "@/server/movies";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!(await isAdminCookieValue(token))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const { id: movieId } = await context.params;
  try {
    const body = (await request.json().catch(() => ({}))) as { tagIds?: string[] };
    const tagIds = Array.isArray(body.tagIds) ? body.tagIds.filter((x): x is string => typeof x === "string") : [];
    const tags = await setMovieTags(movieId, tagIds);
    return NextResponse.json({ ok: true, tags });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
