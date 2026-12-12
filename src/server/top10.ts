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
  await prisma.$executeRaw`
    DELETE FROM "top10_items" AS item
    WHERE item."profileId" = ${profileId}
      AND NOT EXISTS (
        SELECT 1 FROM "movies" AS movie WHERE movie."id" = item."movieId"
      )
  `;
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
  await prisma.$transaction(async (tx) => {
    await tx.top10Item.deleteMany({ where: { profileId, movieId } });
    const remaining = await tx.top10Item.findMany({
      where: { profileId },
      orderBy: { rank: "asc" },
    });

    for (const [index, item] of remaining.entries()) {
      await tx.top10Item.update({ where: { id: item.id }, data: { rank: -(index + 1) } });
    }
    for (const [index, item] of remaining.entries()) {
      await tx.top10Item.update({ where: { id: item.id }, data: { rank: index + 1 } });
    }
  });
  return { ok: true };
}

export async function reorderTop10(profileId: string, orderedMovieIds: string[]) {
  const items = await prisma.top10Item.findMany({ where: { profileId } });
  const byMovie = new Map(items.map((i) => [i.movieId, i]));
  const filtered = [...new Set(orderedMovieIds)].filter((id) => byMovie.has(id));
  const completeOrder = [...filtered, ...items.map((item) => item.movieId).filter((id) => !filtered.includes(id))];

  await prisma.$transaction(async (tx) => {
    for (const [index, movieId] of completeOrder.entries()) {
      await tx.top10Item.update({
        where: { profileId_movieId: { profileId, movieId } },
        data: { rank: -(index + 1) },
      });
    }
    for (const [index, movieId] of completeOrder.entries()) {
      await tx.top10Item.update({
        where: { profileId_movieId: { profileId, movieId } },
        data: { rank: index + 1 },
      });
    }
  });
  return { ok: true };
}

export async function replaceTop10(profileId: string, orderedMovieIds: string[]) {
  await prisma.$transaction(async (tx) => {
    await tx.top10Item.deleteMany({ where: { profileId } });
    if (orderedMovieIds.length === 0) return;
    await tx.top10Item.createMany({
      data: orderedMovieIds.map((movieId, index) => ({ profileId, movieId, rank: index + 1 })),
    });
  });
  return { ok: true };
}
