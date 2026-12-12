import "server-only";

import { prisma } from "@/lib/db";
import { ensureDefaultProfiles } from "@/lib/auth";
import { PROFILE_COLORS } from "@/lib/constants";

export type ProfileStats = {
  profileId: string;
  slug: "nicolas" | "ester";
  displayName: string;
  watchedCount: number;
  watchlistCount: number;
  favoritesCount: number;
  averageRating: number | null;
  ratingDistribution: number[];
  favoriteGenres: { name: string; count: number }[];
  recentWatches: {
    id: string;
    watchedDate: Date | null;
    rating: number | null;
    movie: { title: string };
  }[];
  top10Count: number;
};

export async function getProfileStats(slug: "nicolas" | "ester"): Promise<ProfileStats | null> {
  const profiles = await ensureDefaultProfiles();
  const profile = profiles.find((p) => p.slug === slug);
  if (!profile) return null;

  const [watched, watchlist, favorites, avgAgg, ratingRows, favGenres, recent, top10Count] =
    await Promise.all([
      prisma.movieEntry.count({ where: { profileId: profile.id, status: "WATCHED" } }),
      prisma.movieEntry.count({ where: { profileId: profile.id, status: "WATCHLIST" } }),
      prisma.movieEntry.count({ where: { profileId: profile.id, isFavorite: true } }),
      prisma.movieEntry.aggregate({
        where: { profileId: profile.id, rating: { not: null } },
        _avg: { rating: true },
      }),
      prisma.movieEntry.findMany({
        where: { profileId: profile.id, rating: { not: null } },
        select: { rating: true },
      }),
      prisma.$queryRaw<Array<{ name: string; count: bigint }>>`
        SELECT g.name as name, COUNT(*)::bigint as count
        FROM movie_entries me
        JOIN movie_genres mg ON mg."movieId" = me."movieId"
        JOIN genres g ON g.id = mg."genreId"
        WHERE me."profileId" = ${profile.id} AND me.status = 'WATCHED'
        GROUP BY g.name
        ORDER BY count DESC
        LIMIT 6
      `,
      prisma.movieEntry.findMany({
        where: { profileId: profile.id, status: "WATCHED" },
        orderBy: [{ watchedDate: "desc" }, { updatedAt: "desc" }],
        take: 6,
        select: {
          id: true,
          watchedDate: true,
          rating: true,
          movie: { select: { title: true } },
        },
      }),
      prisma.top10Item.count({ where: { profileId: profile.id } }),
    ]);

  // 0-10 buckets (index 0 => rating 0, ..., index 10 => rating 10)
  const ratingDistribution = Array.from({ length: 11 }, () => 0);
  for (const row of ratingRows) {
    const r = Number(row.rating);
    if (!Number.isFinite(r)) continue;
    const idx = Math.max(0, Math.min(10, Math.round(r)));
    ratingDistribution[idx] += 1;
  }

  const favoriteGenres = favGenres.map((g) => ({ name: g.name, count: Number(g.count) }));

  return {
    profileId: profile.id,
    slug: profile.slug as "nicolas" | "ester",
    displayName: profile.displayName,
    watchedCount: watched,
    watchlistCount: watchlist,
    favoritesCount: favorites,
    averageRating: avgAgg._avg.rating ? Number(avgAgg._avg.rating) : null,
    ratingDistribution,
    favoriteGenres,
    recentWatches: recent.map((entry) => ({
      id: entry.id,
      watchedDate: entry.watchedDate,
      rating: entry.rating === null ? null : Number(entry.rating),
      movie: { title: entry.movie.title },
    })),
    top10Count,
  };
}

export type DashboardProfileSummary = {
  slug: "nicolas" | "ester";
  name: string;
  watchedCount: number;
  avgRating: number | null;
  favoritesCount: number;
};

export type DashboardStats = {
  totalMovies: number;
  watchlistCount: number;
  favoritesCount: number;
  avgRatingAll: number | null;
  totalWatchMin: number;
  profiles: DashboardProfileSummary[];
  nicolas: DashboardProfileSummary | null;
  ester: DashboardProfileSummary | null;
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const profilesPromise = ensureDefaultProfiles();
  const totalsPromise = Promise.all([
    prisma.movie.count({ where: { entries: { some: { status: "WATCHED" } } } }),
    prisma.movie.count({ where: { entries: { some: { status: "WATCHLIST" } } } }),
    prisma.movie.count({ where: { entries: { some: { isFavorite: true } } } }),
    prisma.movieEntry.aggregate({
      where: { rating: { not: null } },
      _avg: { rating: true },
    }),
    prisma.movie.aggregate({
      where: { entries: { some: { status: "WATCHED" } }, runtime: { not: null } },
      _sum: { runtime: true },
    }),
  ]);
  const profileEntriesPromise = profilesPromise.then((profiles) =>
    Promise.all(
      profiles
        .filter((p): p is typeof p & { slug: "nicolas" | "ester" } => p.slug === "nicolas" || p.slug === "ester")
        .map(async (p) => {
          const [watchedCount, favCount, pAvg] = await Promise.all([
            prisma.movieEntry.count({ where: { profileId: p.id, status: "WATCHED" } }),
            prisma.movieEntry.count({ where: { profileId: p.id, isFavorite: true } }),
            prisma.movieEntry.aggregate({
              where: { profileId: p.id, rating: { not: null } },
              _avg: { rating: true },
            }),
          ]);
          return {
            slug: p.slug,
            name: p.displayName,
            watchedCount,
            avgRating: pAvg._avg.rating ? Number(pAvg._avg.rating) : null,
            favoritesCount: favCount,
          } satisfies DashboardProfileSummary;
        }),
    ),
  );
  const [[totalMovies, watchlistCount, favoritesCount, avgAgg, runtimeAgg], profileEntries] = await Promise.all([
    totalsPromise,
    profileEntriesPromise,
  ]);

  const nicolas = profileEntries.find((p) => p.slug === "nicolas") ?? null;
  const ester = profileEntries.find((p) => p.slug === "ester") ?? null;

  return {
    totalMovies,
    watchlistCount,
    favoritesCount,
    avgRatingAll: avgAgg._avg.rating ? Number(avgAgg._avg.rating) : null,
    totalWatchMin: runtimeAgg._sum.runtime ?? 0,
    profiles: profileEntries,
    nicolas,
    ester,
  };
}
