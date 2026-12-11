import "server-only";
import { prisma } from "@/lib/db";
import { ensureDefaultProfiles } from "@/lib/auth";

const movieInclude = {
  genres: { include: { genre: true } },
  tags: { include: { tag: true } },
  entries: { include: { profile: true } },
  top10: { include: { profile: true } },
  watchlist: { include: { profile: true } },
} as const;

export async function getTop10(profileId: string) {
  return prisma.top10Item.findMany({
    where: { profileId },
    include: { movie: { include: movieInclude } },
    orderBy: { rank: "asc" },
  });
}

export async function getTop10BySlug(slug: string) {
  const profiles = await ensureDefaultProfiles();
  const profile = profiles.find((p) => p.slug === slug);
  if (!profile) return null;
  const items = await getTop10(profile.id);
  return { profile, items };
}

export async function addToTop10(profileId: string, movieId: string) {
  const existing = await prisma.top10Item.findUnique({
    where: { profileId_movieId: { profileId, movieId } },
  });
  if (existing) return existing;

  const count = await prisma.top10Item.count({ where: { profileId } });
  if (count >= 10) throw new Error("TOP10_LIMIT");

  return prisma.top10Item.create({
    data: { profileId, movieId, rank: count + 1 },
  });
}

export async function removeFromTop10(profileId: string, movieId: string) {
  const item = await prisma.top10Item.findUnique({
    where: { profileId_movieId: { profileId, movieId } },
  });
  if (!item) return { ok: true };
  await prisma.top10Item.delete({ where: { id: item.id } });

  // recompact ranks
  const remaining = await prisma.top10Item.findMany({
    where: { profileId },
    orderBy: { rank: "asc" },
  });
  await Promise.all(
    remaining.map((it, idx) =>
      prisma.top10Item.update({ where: { id: it.id }, data: { rank: idx + 1 } }),
    ),
  );
  return { ok: true };
}

export async function reorderTop10(profileId: string, orderedMovieIds: string[]) {
  const items = await prisma.top10Item.findMany({ where: { profileId } });
  const byMovie = new Map(items.map((i) => [i.movieId, i]));
  const filtered = orderedMovieIds.filter((id) => byMovie.has(id));
  await Promise.all(
    filtered.map((movieId, idx) =>
      prisma.top10Item.update({
        where: { profileId_movieId: { profileId, movieId } },
        data: { rank: idx + 1 },
      }),
    ),
  );
  return { ok: true };
}
