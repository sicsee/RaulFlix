import "server-only";
import { prisma } from "@/lib/db";
import { ensureDefaultProfiles } from "@/lib/auth";

export async function getProfileStats(profileId: string) {
  const [watched, watchlist, favorites, avgAgg, ratings, top10] = await Promise.all([
    prisma.movieEntry.count({ where: { profileId, status: "WATCHED" } }),
    prisma.movieEntry.count({ where: { profileId, status: "WATCHLIST" } }),
    prisma.movieEntry.count({ where: { profileId, status: "WATCHED", isFavorite: true } }),
    prisma.movieEntry.aggregate({ where: { profileId, status: "WATCHED", rating: { not: null } }, _avg: { rating: true } }),
    prisma.movieEntry.findMany({
      where: { profileId, status: "WATCHED", rating: { not: null } },
      select: { rating: true },
    }),
    prisma.top10Item.count({ where: { profileId } }),
  ]);

  const buckets: Record<string, number> = {};
  for (let i = 0; i <= 10; i++) buckets[String(i)] = 0;
  for (const r of ratings) {
    if (r.rating == null) continue;
    const key = String(Math.floor(Number(r.rating)));
    buckets[key] = (buckets[key] || 0) + 1;
  }
  const ratingDistribution = Object.entries(buckets).map(([rating, count]) => ({ rating: Number(rating), count }));

  // Favorite genres
  const watchedEntries = await prisma.movieEntry.findMany({
    where: { profileId, status: "WATCHED" },
    select: { movie: { select: { genres: { select: { genre: { select: { name: true, slug: true } } } } } } },
  });
  const genreCounts = new Map<string, { name: string; slug: string; count: number }>();
  for (const e of watchedEntries) {
    for (const mg of e.movie.genres) {
      const g = mg.genre;
      const prev = genreCounts.get(g.slug);
      if (prev) prev.count += 1;
      else genreCounts.set(g.slug, { name: g.name, slug: g.slug, count: 1 });
    }
  }
  const favoriteGenres = Array.from(genreCounts.values()).sort((a, b) => b.count - a.count).slice(0, 8);

  return {
    watchedCount: watched,
    watchlistCount: watchlist,
    favoritesCount: favorites,
    averageRating: avgAgg._avg.rating ? Number(avgAgg._avg.rating) : null,
    ratingDistribution,
    favoriteGenres,
    top10Count: top10,
  };
}

export async function getTop10(profileId: string) {
  return prisma.top10Item.findMany({
    where: { profileId },
    orderBy: { rank: "asc" },
    include: {
      movie: {
        include: {
          entries: { include: { profile: true } },
          genres: { include: { genre: true }, take: 2 },
        },
      },
    },
  });
}

export async function setTop10(movieId: string, profileSlug: "nicolas" | "ester", rank: number) {
  await ensureDefaultProfiles();
  if (!Number.isInteger(rank) || rank < 1 || rank > 10) throw new Error("INVALID_RANK");
  const profile = await prisma.profile.findUnique({ where: { slug: profileSlug } });
  if (!profile) throw new Error("PROFILE_NOT_FOUND");

  // Ensure movie exists in entries context (optional) - just upsert slot
  return prisma.$transaction(async (tx) => {
    // Remove any existing top10 item for this movie/profile
    await tx.top10Item.deleteMany({ where: { profileId: profile.id, movieId } });
    // Remove any item currently occupying this rank
    await tx.top10Item.deleteMany({ where: { profileId: profile.id, rank } });
    // Create new
    return tx.top10Item.create({
      data: { profileId: profile.id, movieId, rank },
      include: { movie: { select: { id: true, title: true } } },
    });
  });
}

export async function removeTop10(movieId: string, profileSlug: "nicolas" | "ester") {
  await ensureDefaultProfiles();
  const profile = await prisma.profile.findUnique({ where: { slug: profileSlug } });
  if (!profile) throw new Error("PROFILE_NOT_FOUND");
  await prisma.top10Item.deleteMany({ where: { profileId: profile.id, movieId } });
  return { ok: true };
}

export async function setMovieTags(movieId: string, tagIds: string[]) {
  const unique = Array.from(new Set(tagIds.filter(Boolean)));
  await prisma.$transaction([
    prisma.movieTag.deleteMany({ where: { movieId } }),
    ...(unique.length
      ? [prisma.movieTag.createMany({ data: unique.map((tagId) => ({ movieId, tagId })), skipDuplicates: true })]
      : []),
  ]);
  return prisma.movie.findUnique({
    where: { id: movieId },
    include: { tags: { include: { tag: true } } },
  });
}
