import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { getTop10, reorderTop10 } from "@/server/top10";

type Ctx = { params: Promise<{ slug: string }> };

async function requireSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return isAuthenticatedCookieValue(token);
}

export async function GET(_request: NextRequest, context: Ctx) {
  if (!(await requireSession())) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { slug } = await context.params;
  const profile = await prisma.profile.findUnique({ where: { slug } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  const items = await getTop10(profile.id);
  return NextResponse.json({ items: items.map((item) => ({ id: item.movieId, rank: item.rank })) });
}

export async function PUT(request: NextRequest, context: Ctx) {
  if (!(await requireSession())) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { slug } = await context.params;
  const profile = await prisma.profile.findUnique({ where: { slug } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as { movieIds?: unknown };
  if (!Array.isArray(body.movieIds)) {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  const ids = Array.from(new Set(body.movieIds.filter((id): id is string => typeof id === "string")));
  if (ids.length > 10) return NextResponse.json({ error: "TOP10_LIMIT" }, { status: 400 });

  const movies = await prisma.movie.findMany({ where: { id: { in: ids } }, select: { id: true } });
  if (movies.length !== ids.length) {
    return NextResponse.json({ error: "MOVIE_NOT_FOUND" }, { status: 404 });
  }

  try {
    await prisma.top10Item.deleteMany({
      where: { profileId: profile.id, movieId: { notIn: ids.length ? ids : [""] } },
    });
    for (const movieId of ids) {
      await prisma.top10Item.upsert({
        where: { profileId_movieId: { profileId: profile.id, movieId } },
        update: {},
        create: { profileId: profile.id, movieId, rank: ids.indexOf(movieId) + 1 },
      });
    }
    await reorderTop10(profile.id, ids);
    return NextResponse.json({ ok: true, items: ids.map((id, index) => ({ id, rank: index + 1 })) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
