import "server-only";

import catalogJson from "@/data/curated-movie-lists.json";
import { ensureDefaultProfiles } from "@/lib/auth";
import { CURATED_MOVIE_LISTS, type CuratedMovie, type CuratedMovieListSlug } from "@/lib/movie-lists";
import { prisma } from "@/lib/db";

const catalog = catalogJson as {
  updatedAt: string | null;
  lists: Record<string, CuratedMovie[]>;
};

function moviesFor(slug: string) {
  return catalog.lists[slug] ?? [];
}

export async function getCuratedListsPageData(profileSlug: "nicolas" | "ester", locale: "pt" | "en") {
  const profiles = await ensureDefaultProfiles();
  const profile = profiles.find((item) => item.slug === profileSlug);
  if (!profile) return null;

  const [savedRows, watchedEntries] = await Promise.all([
    prisma.savedCuratedList.findMany({ where: { profileId: profile.id }, select: { listKey: true } }),
    prisma.movieEntry.findMany({ where: { profileId: profile.id, status: "WATCHED" }, select: { movie: { select: { tmdbId: true } } } }),
  ]);
  const savedListKeys = new Set(savedRows.map((item) => item.listKey));
  const watchedIds = new Set(watchedEntries.map((item) => item.movie.tmdbId));
  const lists = CURATED_MOVIE_LISTS.map((definition) => {
    const movies = moviesFor(definition.slug);
    const watchedCount = movies.filter((movie) => watchedIds.has(movie.id)).length;
    return {
      slug: definition.slug,
      title: definition.title[locale],
      description: definition.description[locale],
      movieCount: movies.length,
      watchedCount,
      percent: movies.length ? Math.round((watchedCount / movies.length) * 100) : 0,
      covers: movies.slice(0, 4),
    };
  });

  return {
    profile: { slug: profileSlug, name: profile.displayName },
    lists,
    savedListKeys: [...savedListKeys].filter((key): key is CuratedMovieListSlug => CURATED_MOVIE_LISTS.some((list) => list.slug === key)),
    catalogUpdatedAt: catalog.updatedAt,
    catalogReady: lists.some((list) => list.movieCount > 0),
  };
}

export async function getCuratedListDetailData(profileSlug: "nicolas" | "ester", slug: string, locale: "pt" | "en") {
  const definition = CURATED_MOVIE_LISTS.find((list) => list.slug === slug);
  if (!definition) return null;
  const profiles = await ensureDefaultProfiles();
  const profile = profiles.find((item) => item.slug === profileSlug);
  if (!profile) return null;

  const movies = moviesFor(definition.slug);
  const tmdbIds = movies.map((movie) => movie.id);
  const [saved, watchedEntries] = await Promise.all([
    prisma.savedCuratedList.findUnique({ where: { profileId_listKey: { profileId: profile.id, listKey: definition.slug } }, select: { id: true } }),
    tmdbIds.length ? prisma.movieEntry.findMany({
      where: { profileId: profile.id, status: "WATCHED", movie: { tmdbId: { in: tmdbIds } } },
      select: { movie: { select: { tmdbId: true } } },
    }) : Promise.resolve([]),
  ]);
  const watchedIds = new Set(watchedEntries.map((entry) => entry.movie.tmdbId));
  const watchedCount = movies.filter((movie) => watchedIds.has(movie.id)).length;

  return {
    profile: { slug: profileSlug, name: profile.displayName },
    slug: definition.slug,
    title: definition.title[locale],
    description: definition.description[locale],
    movies,
    watchedIds: [...watchedIds],
    watchedCount,
    percent: movies.length ? Math.round((watchedCount / movies.length) * 100) : 0,
    saved: Boolean(saved),
    catalogUpdatedAt: catalog.updatedAt,
  };
}
