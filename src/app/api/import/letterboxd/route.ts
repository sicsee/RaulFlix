import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { canEditProfileCookieValue, verifySessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { searchMovies } from "@/lib/tmdb";
import { createMovieFromTmdb } from "@/server/movies";

const schema = z.object({
  profile: z.enum(["nicolas", "ester"]),
  entries: z.array(z.object({ title: z.string().trim().min(1).max(250), year: z.number().int().nullable(), watchedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })).min(1).max(1000),
});
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_IMPORT_FILE" }, { status: 400 });
  if (!(await canEditProfileCookieValue(token, body.data.profile))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  try {
    const profile = await prisma.profile.findUnique({ where: { slug: body.data.profile } });
    if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
    const latestByTmdbId = new Map<number, { watchedDate: string; title: string }>();
    const unmatched = new Set<string>();
    for (let offset = 0; offset < body.data.entries.length; offset += 8) {
      const batch = body.data.entries.slice(offset, offset + 8);
      const resolved = await Promise.all(batch.map(async (row) => {
        const result = await searchMovies(row.title, 1, row.year ?? undefined);
        const wanted = normalize(row.title);
        const candidates = result.results.filter((item) => {
          const names = [item.title, item.original_title].map(normalize);
          const year = Number(item.release_date?.slice(0, 4)) || null;
          return names.includes(wanted) && (!row.year || !year || year === row.year);
        });
        const exact = candidates.sort((a, b) => {
          const ay = a.release_date?.slice(0, 4) === String(row.year) ? 0 : 1;
          const by = b.release_date?.slice(0, 4) === String(row.year) ? 0 : 1;
          return ay - by;
        })[0];
        return { row, tmdbId: exact?.id };
      }));
      for (const { row, tmdbId } of resolved) {
        if (!tmdbId) { unmatched.add(row.title); continue; }
        const previous = latestByTmdbId.get(tmdbId);
        if (!previous || row.watchedDate > previous.watchedDate) latestByTmdbId.set(tmdbId, { watchedDate: row.watchedDate, title: row.title });
      }
    }

    let imported = 0;
    let skipped = 0;
    for (const [tmdbId, entry] of latestByTmdbId) {
      let movie = await prisma.movie.findUnique({ where: { tmdbId }, select: { id: true } });
      if (!movie) movie = await createMovieFromTmdb(tmdbId);
      const watchedDate = new Date(`${entry.watchedDate}T12:00:00.000Z`);
      const existing = await prisma.movieEntry.findUnique({ where: { movieId_profileId: { movieId: movie.id, profileId: profile.id } } });
      if (existing) {
        if (existing.status === "WATCHED" && existing.watchedDate && existing.watchedDate >= watchedDate) { skipped++; continue; }
        await prisma.movieEntry.update({ where: { id: existing.id }, data: { status: "WATCHED", watchedDate } });
      } else {
        await prisma.movieEntry.create({ data: { movieId: movie.id, profileId: profile.id, status: "WATCHED", watchedDate } });
      }
      imported++;
    }
    return NextResponse.json({ imported, skipped, unmatched: [...unmatched] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "IMPORT_FAILED";
    const status = message === "TMDB_API_KEY_MISSING" ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
