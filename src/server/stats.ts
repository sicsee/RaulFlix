import "server-only";

import { prisma } from "@/lib/db";
import { ensureDefaultProfiles } from "@/lib/auth";
import { PROFILE_COLORS } from "@/lib/constants";

export type FinalCutMovie = {
  id: string;
  mediaType?: "movie" | "tv";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseYear: number | null;
  runtime: number | null;
  rating: number | null;
  watchedAt: Date;
  genres: string[];
};

export type MonthlyFinalCut = {
  slug: "nicolas" | "ester";
  profileName: string;
  movies: FinalCutMovie[];
  watchedCount: number;
  totalMinutes: number;
  averageRating: number | null;
  daysWatched: number;
  favoriteGenres: { name: string; count: number }[];
  topMovies: FinalCutMovie[];
  latestMovies: FinalCutMovie[];
  backgroundMovie: { posterPath: string | null; backdropPath: string | null } | null;
};

export async function getMonthlyFinalCut(
  slug: "nicolas" | "ester",
  month: Date,
): Promise<MonthlyFinalCut | null> {
  const profiles = await ensureDefaultProfiles();
  const profile = profiles.find((candidate) => candidate.slug === slug);
  if (!profile) return null;

  const start = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1));
  const end = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
  const [entries, seriesEntries, favoriteBackground] = await Promise.all([prisma.movieEntry.findMany({
    where: {
      profileId: profile.id,
      status: "WATCHED",
      OR: [
        { watchedDate: { gte: start, lt: end } },
        { watchedDate: null, createdAt: { gte: start, lt: end } },
      ],
    },
    include: { movie: { include: { genres: { include: { genre: true } } } } },
  }), prisma.seriesEntry.findMany({ where: { profileId: profile.id, status: "WATCHED", OR: [{ watchedDate: { gte: start, lt: end } }, { watchedDate: null, createdAt: { gte: start, lt: end } }] }, include: { series: true } }), prisma.movieEntry.findFirst({
    where: { profileId: profile.id, isFavorite: true },
    orderBy: [{ rating: "desc" }, { updatedAt: "desc" }],
    include: { movie: true },
  })]);

  const movies: FinalCutMovie[] = entries.map((entry) => ({
    id: entry.movie.id,
    title: entry.movie.title,
    posterPath: entry.movie.posterPath,
    backdropPath: entry.movie.backdropPath,
    releaseYear: entry.movie.releaseYear,
    runtime: entry.movie.runtime,
    rating: entry.rating == null ? null : Number(entry.rating),
    watchedAt: entry.watchedDate ?? entry.createdAt,
    genres: entry.movie.genres.map((item) => item.genre.name),
  })).sort((a, b) => b.watchedAt.getTime() - a.watchedAt.getTime());

  const series: FinalCutMovie[] = seriesEntries.map((entry) => ({
    id: entry.series.id,
    mediaType: "tv",
    title: entry.series.name,
    posterPath: entry.series.posterPath,
    backdropPath: entry.series.backdropPath,
    releaseYear: entry.series.firstAirDate?.getFullYear() ?? null,
    runtime: null,
    rating: entry.rating == null ? null : Number(entry.rating),
    watchedAt: entry.watchedDate ?? entry.createdAt,
    genres: [],
  }));
  const allEntries = [...movies, ...series].sort((a, b) => b.watchedAt.getTime() - a.watchedAt.getTime());

  const ratedMovies = allEntries.filter((movie): movie is FinalCutMovie & { rating: number } => movie.rating != null);
  const averageRating = ratedMovies.length
    ? ratedMovies.reduce((sum, movie) => sum + movie.rating, 0) / ratedMovies.length
    : null;
  const genreCounts = new Map<string, number>();
  for (const movie of movies) {
    for (const genre of movie.genres) genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
  }
  const favoriteGenres = [...genreCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 4);
  const topMovies = [...ratedMovies]
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.watchedAt.getTime() - a.watchedAt.getTime())
    .slice(0, 3);

  return {
    slug,
    profileName: profile.displayName,
    movies: allEntries,
    watchedCount: allEntries.length,
    totalMinutes: movies.reduce((sum, movie) => sum + (movie.runtime ?? 0), 0),
    averageRating,
    daysWatched: new Set(allEntries.map((movie) => movie.watchedAt.toISOString().slice(0, 10))).size,
    favoriteGenres,
    topMovies,
    latestMovies: allEntries.slice(0, 5),
    backgroundMovie: favoriteBackground
      ? { posterPath: favoriteBackground.movie.posterPath, backdropPath: favoriteBackground.movie.backdropPath }
      : ratedMovies[0]
        ? { posterPath: ratedMovies[0].posterPath, backdropPath: ratedMovies[0].backdropPath }
        : null,
  };
}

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
    prisma.tvSeries.count({ where: { entries: { some: { status: "WATCHED" } } } }),
    prisma.tvSeries.count({ where: { entries: { some: { status: "WATCHLIST" } } } }),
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
  const [[totalMovies, watchlistCount, favoritesCount, avgAgg, runtimeAgg, watchedSeriesCount, watchlistSeriesCount], profileEntries] = await Promise.all([
    totalsPromise,
    profileEntriesPromise,
  ]);

  const nicolas = profileEntries.find((p) => p.slug === "nicolas") ?? null;
  const ester = profileEntries.find((p) => p.slug === "ester") ?? null;

  return {
    totalMovies: totalMovies + watchedSeriesCount,
    watchlistCount: watchlistCount + watchlistSeriesCount,
    favoritesCount,
    avgRatingAll: avgAgg._avg.rating ? Number(avgAgg._avg.rating) : null,
    totalWatchMin: runtimeAgg._sum.runtime ?? 0,
    profiles: profileEntries,
    nicolas,
    ester,
  };
}
