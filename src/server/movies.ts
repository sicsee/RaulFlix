import "server-only";

import { prisma } from "@/lib/db";
import { ensureDefaultProfiles } from "@/lib/auth";
import { getMovieDetails } from "@/lib/tmdb";
import type { MovieCardDTO, MovieSort, StatusFilter } from "@/lib/types";
import { Prisma, MovieEntryStatus } from "@prisma/client";

export const movieListInclude = {
  genres: { include: { genre: true } },
  tags: { include: { tag: true } },
  entries: { include: { profile: true } },
  top10: { include: { profile: true } },
} satisfies Prisma.MovieInclude;

export const movieDetailInclude = movieListInclude;

export type MovieWithRelations = Prisma.MovieGetPayload<{
  include: typeof movieListInclude;
}>;

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function decimalToNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const n = Number((value as { toString?: () => string }).toString?.() ?? value);
  return Number.isFinite(n) ? n : null;
}

export function mapMovieListItem(movie: MovieWithRelations): MovieCardDTO {
  const entries = movie.entries.map((e) => {
    const rating = decimalToNumber(e.rating);
    const watchedAt = toIso(e.watchedDate);
    return {
      id: e.id,
      profileId: e.profileId,
      profileSlug: e.profile.slug as "nicolas" | "ester",
      profileName: e.profile.displayName,
      profileColor: e.profile.themeColor,
      avatarUrl: e.profile.avatarUrl ?? null,
      profile: {
        slug: e.profile.slug as "nicolas" | "ester",
        name: e.profile.displayName,
        avatarColor: e.profile.themeColor,
      },
      status: e.status as "WATCHED" | "WATCHLIST",
      rating,
      reviewText: e.reviewShort ?? null,
      watchedAt,
      favorited: Boolean(e.isFavorite),
      watchedDate: watchedAt,
      isFavorite: Boolean(e.isFavorite),
    };
  });

  const nicolas = entries.find((e) => e.profileSlug === "nicolas") ?? null;
  const ester = entries.find((e) => e.profileSlug === "ester") ?? null;
  const ratings = [nicolas?.rating, ester?.rating].filter((v): v is number => typeof v === "number");
  const coupleRating = ratings.length === 2 ? Number(((ratings[0] + ratings[1]) / 2).toFixed(1)) : (ratings[0] ?? null);

  return {
    id: movie.id,
    tmdbId: movie.tmdbId,
    title: movie.title,
    originalTitle: movie.originalTitle ?? null,
    overview: movie.overview ?? null,
    tagline: movie.tagline ?? null,
    posterPath: movie.posterPath ?? null,
    backdropPath: movie.backdropPath ?? null,
    releaseDate: toIso(movie.releaseDate),
    releaseYear: movie.releaseYear ?? null,
    runtime: movie.runtime ?? null,
    originalLanguage: movie.originalLanguage ?? null,
    genres: movie.genres.map((g) => ({ id: g.genre.id, name: g.genre.name, slug: g.genre.slug })),
    tags: movie.tags.map((t) => ({ id: t.tag.id, name: t.tag.name, color: t.tag.color ?? null })),
    entries,
    coupleRating,
    avgRating: coupleRating,
    createdAt: movie.createdAt.toISOString(),
    updatedAt: movie.updatedAt.toISOString(),
  };
}

type ListOptions = {
  q?: string | null;
  status?: StatusFilter;
  sort?: MovieSort;
  profile?: "nicolas" | "ester" | "both" | null;
  genre?: string | null;
  tag?: string | null;
  year?: number | null;
  watchedBy?: "nicolas" | "ester" | null;
  watchedByBoth?: boolean;
  favoritedBy?: "nicolas" | "ester" | null;
  limit?: number;
  page?: number;
  pageSize?: number;
};

function buildWhere(opts: ListOptions): Prisma.MovieWhereInput {
  const where: Prisma.MovieWhereInput = {};
  const and: Prisma.MovieWhereInput[] = [];

  if (opts.q) {
    const q = opts.q.trim();
    if (q) {
      and.push({
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { originalTitle: { contains: q, mode: "insensitive" } },
          { overview: { contains: q, mode: "insensitive" } },
        ],
      });
    }
  }

  if (opts.genre) and.push({ genres: { some: { genre: { OR: [{ slug: opts.genre }, { name: opts.genre }] } } } });
  if (opts.tag) and.push({ tags: { some: { tag: { name: { equals: opts.tag, mode: "insensitive" } } } } });
  if (opts.year) and.push({ releaseYear: opts.year });
  if (opts.watchedBy) {
    and.push({
      entries: {
        some: { profile: { slug: opts.watchedBy }, status: "WATCHED" },
      },
    });
  }
  if (opts.watchedByBoth) {
    for (const slug of ["nicolas", "ester"] as const) {
      and.push({ entries: { some: { profile: { slug }, status: "WATCHED" } } });
    }
  }

  const status = opts.status ?? "ALL";
  const profile = opts.profile ?? "both";

  if (opts.favoritedBy) {
    and.push({ entries: { some: { profile: { slug: opts.favoritedBy }, isFavorite: true } } });
  }

  if (status !== "ALL") {
    if (profile === "nicolas" || profile === "ester") {
      and.push({ entries: { some: { profile: { slug: profile }, status: status as MovieEntryStatus } } });
    } else {
      and.push({ entries: { some: { status: status as MovieEntryStatus } } });
    }
  }

  if (and.length > 0) where.AND = and;
  return where;
}

function buildOrderBy(sort: MovieSort | undefined): Prisma.MovieOrderByWithRelationInput[] {
  switch (sort) {
    case "oldest":
      return [{ createdAt: "asc" }];
    case "title_asc":
      return [{ title: "asc" }];
    case "title_desc":
      return [{ title: "desc" }];
    case "release_desc":
      return [{ releaseYear: "desc" }, { title: "asc" }];
    case "release_asc":
      return [{ releaseYear: "asc" }, { title: "asc" }];
    case "runtime_desc":
      return [{ runtime: "desc" }, { title: "asc" }];
    case "runtime_asc":
      return [{ runtime: "asc" }, { title: "asc" }];
    case "rating_desc":
    case "rating_asc":
      return [{ updatedAt: "desc" }, { title: "asc" }];
    case "watched_desc":
      return [{ updatedAt: "desc" }, { createdAt: "desc" }];
    case "recent":
    default:
      return [{ createdAt: "desc" }];
  }
}

export type ListMoviesResult = {
  items: MovieCardDTO[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export async function listMovies(opts: ListOptions = {}): Promise<ListMoviesResult> {
  const where = buildWhere(opts);
  const orderBy = buildOrderBy(opts.sort);
  const pageSize = Math.max(1, Math.min(opts.pageSize ?? opts.limit ?? 24, 100));
  const page = Math.max(1, opts.page ?? 1);
  const skip = (page - 1) * pageSize;

  const shouldSortByRating = opts.sort === "rating_desc" || opts.sort === "rating_asc";
  if (shouldSortByRating) {
    const all = await prisma.movie.findMany({ where, include: movieListInclude });
    const mapped = all.map(mapMovieListItem);
    mapped.sort((a, b) => {
      const ar = a.coupleRating ?? a.avgRating ?? -1;
      const br = b.coupleRating ?? b.avgRating ?? -1;
      if (ar !== br) return opts.sort === "rating_asc" ? ar - br : br - ar;
      return a.title.localeCompare(b.title, "pt-BR");
    });
    const total = mapped.length;
    const items = mapped.slice(skip, skip + pageSize);
    return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
  }

  const [total, rows] = await Promise.all([
    prisma.movie.count({ where }),
    prisma.movie.findMany({ where, include: movieListInclude, orderBy, skip, take: pageSize }),
  ]);

  const items = rows.map(mapMovieListItem);
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getMovieRecommendationSignals() {
  await ensureDefaultProfiles();
  const movies = await prisma.movie.findMany({
    select: {
      tmdbId: true,
      genres: { select: { genre: { select: { tmdbId: true } } } },
      entries: {
        where: { status: "WATCHED" },
        select: { rating: true, isFavorite: true },
      },
    },
  });

  const genreScores = new Map<number, number>();
  for (const movie of movies) {
    const watchedEntries = movie.entries;
    if (watchedEntries.length === 0) continue;
    const movieScore = watchedEntries.reduce((total, entry) => {
      const rating = entry.rating == null ? 6 : Number(entry.rating.toString());
      const ratingWeight = Math.max(0, Math.min(1, (rating - 5) / 5));
      return total + 0.5 + ratingWeight + (entry.isFavorite ? 1.5 : 0);
    }, 0) / watchedEntries.length;

    for (const { genre } of movie.genres) {
      if (genre.tmdbId == null) continue;
      genreScores.set(genre.tmdbId, (genreScores.get(genre.tmdbId) ?? 0) + movieScore);
    }
  }

  const genreIds = [...genreScores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([genreId]) => genreId);

  return { genreIds, movieIds: movies.map((movie) => movie.tmdbId) };
}

export async function getMovieById(id: string) {
  await ensureDefaultProfiles();
  const movie = await prisma.movie.findUnique({
    where: { id },
    include: movieDetailInclude,
  });
  return movie;
}

export async function getMovieByTmdbId(tmdbId: number) {
  return prisma.movie.findUnique({
    where: { tmdbId },
    include: movieDetailInclude,
  });
}

export async function createMovieFromTmdb(tmdbId: number) {
  await ensureDefaultProfiles();
  const existing = await prisma.movie.findUnique({ where: { tmdbId }, include: movieDetailInclude });
  if (existing) return existing;

  const tmdb = await getMovieDetails(tmdbId);
  const genres = tmdb.genres ?? [];
  const releaseDate = tmdb.release_date ? new Date(tmdb.release_date) : null;
  const releaseYear = tmdb.release_date ? Number(tmdb.release_date.slice(0, 4)) || null : null;

  return prisma.movie.create({
    data: {
      tmdbId: tmdb.id,
      title: tmdb.title || tmdb.original_title || "Sem titulo",
      originalTitle: tmdb.original_title || null,
      overview: tmdb.overview || null,
      tagline: tmdb.tagline || null,
      posterPath: tmdb.poster_path || null,
      backdropPath: tmdb.backdrop_path || null,
      releaseDate,
      releaseYear,
      runtime: tmdb.runtime ?? null,
      originalLanguage: tmdb.original_language || null,
      voteAverageTmdb:
        typeof tmdb.vote_average === "number" ? new Prisma.Decimal(tmdb.vote_average.toFixed(3)) : null,
      director: tmdb.director ?? null,
      cast: tmdb.cast ?? null,
      genres: {
        create: genres.map((g) => ({
          genre: {
            connectOrCreate: {
              where: { tmdbId: g.id },
              create: {
                tmdbId: g.id,
                name: g.name,
                slug: g.name
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-+|-+$/g, ""),
              },
            },
          },
        })),
      },
    },
    include: movieDetailInclude,
  });
}

type InitialProfileEntryInput = {
  status?: "WATCHED" | "WATCHLIST";
  rating?: number | null;
  reviewText?: string | null;
  reviewShort?: string | null;
  watchedDate?: string | null;
  isFavorite?: boolean;
};

export async function getOrCreateMovieByTmdbId(
  tmdbId: number,
  options?: {
    profileSlug?: "nicolas" | "ester";
    initialEntry?: InitialProfileEntryInput;
    nicolas?: InitialProfileEntryInput;
    ester?: InitialProfileEntryInput;
    initialTags?: string[];
  },
) {
  await ensureDefaultProfiles();

  let movie = await prisma.movie.findUnique({ where: { tmdbId }, include: movieDetailInclude });
  if (!movie) {
    movie = await createMovieFromTmdb(tmdbId);
  }

  const profileSlug = options?.profileSlug;
  const initialEntry = options?.initialEntry;
  if (profileSlug && initialEntry?.status) {
    await upsertMovieEntry({
      movieId: movie.id,
      profileSlug,
      status: initialEntry.status,
      rating: initialEntry.rating ?? null,
      reviewText: initialEntry.reviewText ?? initialEntry.reviewShort ?? null,
      watchedDate: initialEntry.watchedDate ? new Date(initialEntry.watchedDate) : null,
      isFavorite: Boolean(initialEntry.isFavorite),
    });
  }

  for (const slug of ["nicolas", "ester"] as const) {
    const entry = options?.[slug];
    if (entry?.status) {
      await upsertMovieEntry({
        movieId: movie.id,
        profileSlug: slug,
        status: entry.status,
        rating: entry.rating ?? null,
        reviewText: entry.reviewText ?? entry.reviewShort ?? null,
        watchedDate: entry.watchedDate ? new Date(entry.watchedDate) : null,
        isFavorite: Boolean(entry.isFavorite),
      });
    }
  }

  const initialTags = Array.isArray(options?.initialTags) ? options!.initialTags : [];
  if (initialTags.length > 0) {
    await setMovieTags(movie.id, initialTags);
  }

  return prisma.movie.findUnique({ where: { id: movie.id }, include: movieDetailInclude });
}

export async function updateMovie(
  movieId: string,
  data: { title?: string; overview?: string | null; releaseYear?: number | null; runtime?: number | null }
) {
  await ensureDefaultProfiles();
  const existing = await prisma.movie.findUnique({ where: { id: movieId }, select: { id: true } });
  if (!existing) throw new Error("MOVIE_NOT_FOUND");

  const patch: Prisma.MovieUpdateInput = {};
  if (typeof data.title === "string" && data.title.trim()) patch.title = data.title.trim();
  if (data.overview !== undefined) patch.overview = data.overview?.trim() || null;
  if (data.releaseYear !== undefined) patch.releaseYear = data.releaseYear ?? null;
  if (data.runtime !== undefined) patch.runtime = data.runtime ?? null;

  return prisma.movie.update({
    where: { id: movieId },
    data: patch,
    include: movieDetailInclude,
  });
}

type UpsertEntryInput = {
  movieId: string;
  profileSlug: "nicolas" | "ester";
  status: "WATCHED" | "WATCHLIST";
  rating?: number | null;
  reviewText?: string | null;
  watchedDate?: Date | null;
  isFavorite?: boolean;
};

export async function upsertMovieEntry(input: UpsertEntryInput) {
  await ensureDefaultProfiles();
  const profile = await prisma.profile.findUnique({ where: { slug: input.profileSlug } });
  if (!profile) throw new Error("PROFILE_NOT_FOUND");

  const movie = await prisma.movie.findUnique({ where: { id: input.movieId }, select: { id: true } });
  if (!movie) throw new Error("MOVIE_NOT_FOUND");

  const rating = input.rating == null ? null : new Prisma.Decimal(input.rating.toFixed(1));
  const reviewShort = input.reviewText?.trim() || null;

  return prisma.movieEntry.upsert({
    where: { movieId_profileId: { movieId: input.movieId, profileId: profile.id } },
    update: {
      status: input.status as MovieEntryStatus,
      rating,
      reviewShort,
      watchedDate: input.watchedDate ?? null,
      isFavorite: Boolean(input.isFavorite),
    },
    create: {
      movieId: input.movieId,
      profileId: profile.id,
      status: input.status as MovieEntryStatus,
      rating,
      reviewShort,
      watchedDate: input.watchedDate ?? null,
      isFavorite: Boolean(input.isFavorite),
    },
  });
}

export async function deleteMovie(movieId: string) {
  await ensureDefaultProfiles();
  await prisma.$transaction(async (tx) => {
    await tx.top10Item.deleteMany({ where: { movieId } });
    await tx.movie.delete({ where: { id: movieId } });
  });
  return { ok: true };
}

export async function toggleFavorite(input: {
  movieId: string;
  profile: "nicolas" | "ester";
  desired?: boolean;
}) {
  await ensureDefaultProfiles();
  const profile = await prisma.profile.findUnique({ where: { slug: input.profile } });
  if (!profile) throw new Error("PROFILE_NOT_FOUND");

  const existing = await prisma.movieEntry.findUnique({
    where: { movieId_profileId: { movieId: input.movieId, profileId: profile.id } },
  });
  const nextFavorite = typeof input.desired === "boolean" ? input.desired : !existing?.isFavorite;
  if (!existing) {
    const created = await prisma.movieEntry.create({
      data: {
        movieId: input.movieId,
        profileId: profile.id,
        status: "WATCHLIST",
        isFavorite: nextFavorite,
      },
    });
    return { isFavorite: created.isFavorite };
  }
  const updated = await prisma.movieEntry.update({
    where: { id: existing.id },
    data: { isFavorite: nextFavorite },
  });
  return { isFavorite: updated.isFavorite };
}

export async function setWatchlist(movieId: string, profileSlug: "nicolas" | "ester", inWatchlist: boolean) {
  await ensureDefaultProfiles();
  const profile = await prisma.profile.findUnique({ where: { slug: profileSlug } });
  if (!profile) throw new Error("PROFILE_NOT_FOUND");
  const existing = await prisma.movieEntry.findUnique({
    where: { movieId_profileId: { movieId, profileId: profile.id } },
  });
  if (!existing) {
    if (!inWatchlist) return { ok: true };
    await prisma.movieEntry.create({
      data: { movieId, profileId: profile.id, status: "WATCHLIST" },
    });
    return { ok: true };
  }
  await prisma.movieEntry.update({
    where: { id: existing.id },
    data: { status: inWatchlist ? "WATCHLIST" : "WATCHED", watchedDate: inWatchlist ? existing.watchedDate : (existing.watchedDate ?? new Date()) },
  });
  return { ok: true };
}

export async function setMovieTagsByIds(movieId: string, tagIds: string[]) {
  await ensureDefaultProfiles();
  const movie = await prisma.movie.findUnique({ where: { id: movieId }, select: { id: true } });
  if (!movie) throw new Error("MOVIE_NOT_FOUND");
  const unique = Array.from(new Set(tagIds.filter(Boolean)));
  const existingTags = unique.length
    ? await prisma.tag.findMany({ where: { id: { in: unique } }, select: { id: true } })
    : [];
  const validIds = existingTags.map((t) => t.id);

  await prisma.$transaction([
    prisma.movieTag.deleteMany({ where: { movieId, ...(validIds.length ? { tagId: { notIn: validIds } } : {}) } }),
    ...validIds.map((tagId) =>
      prisma.movieTag.upsert({
        where: { movieId_tagId: { movieId, tagId } },
        update: {},
        create: { movieId, tagId },
      }),
    ),
  ]);
  return { ok: true };
}

export async function setMovieTags(movieId: string, tagNamesOrIds: string[]) {
  await ensureDefaultProfiles();
  const cleaned = Array.from(new Set(tagNamesOrIds.map((t) => t.trim()).filter(Boolean)));
  if (cleaned.length === 0) {
    await prisma.movieTag.deleteMany({ where: { movieId } });
    return { ok: true };
  }
  const maybeIds = await prisma.tag.findMany({ where: { id: { in: cleaned } }, select: { id: true } });
  if (maybeIds.length === cleaned.length) {
    return setMovieTagsByIds(movieId, cleaned);
  }

  const tags: { id: string }[] = [];
  for (const name of cleaned.slice(0, 20)) {
    const slug = name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || name.toLowerCase().slice(0, 40);
    const tag = await prisma.tag.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
      select: { id: true },
    });
    tags.push(tag);
  }
  return setMovieTagsByIds(movieId, tags.map((t) => t.id));
}

export async function listDistinctGenres(): Promise<string[]> {
  const rows = await prisma.genre.findMany({
    where: { movies: { some: {} } },
    orderBy: { name: "asc" },
    select: { name: true },
  });
  return rows.map((r) => r.name).filter(Boolean);
}
