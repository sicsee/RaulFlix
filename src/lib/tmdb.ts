import "server-only";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE = "https://image.tmdb.org/t/p";

export type TmdbMovieSummary = {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  original_language: string;
  genre_ids?: number[];
};

export type TmdbMovieDetail = TmdbMovieSummary & {
  runtime: number | null;
  genres?: { id: number; name: string }[];
  tagline?: string | null;
  imdb_id?: string | null;
  status?: string;
  homepage?: string | null;
  credits?: {
    crew?: { job?: string; name?: string }[];
    cast?: { name?: string; order?: number }[];
  };
};

export type TmdbMovieDetailNormalized = TmdbMovieDetail & {
  director: string | null;
  cast: string | null;
};

export type TmdbSearchResponse = {
  page: number;
  results: TmdbMovieSummary[];
  total_pages: number;
  total_results: number;
};

export type TmdbTvSummary = {
  id: number;
  name: string;
  original_name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  vote_average: number;
  original_language: string;
};

export async function searchTv(query: string, page = 1, language = "pt-BR") {
  const q = query.trim();
  if (!q) return { page: 1, results: [], total_pages: 0, total_results: 0 };
  return tmdbFetch<{ page: number; results: TmdbTvSummary[]; total_pages: number; total_results: number }>("/search/tv", { query: q, page }, language);
}

export async function getTvDetails(tmdbId: number, language = "pt-BR") {
  return tmdbFetch<TmdbTvSummary & { number_of_seasons?: number | null }>(`/tv/${tmdbId}`, {}, language);
}

async function tmdbFetch<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  language = "pt-BR",
): Promise<T> {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    throw new Error("TMDB_API_KEY_MISSING");
  }
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", key);
  url.searchParams.set("language", language);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), {
    next: { revalidate: 60 * 60 },
    headers: { accept: "application/json" },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`TMDB_ERROR_${res.status}:${text.slice(0, 120)}`);
  }
  return (await res.json()) as T;
}

export async function searchMovies(
  query: string,
  page = 1,
  year?: string | number,
  language = "pt-BR",
): Promise<TmdbSearchResponse> {
  const q = query.trim();
  if (!q) return { page: 1, results: [], total_pages: 0, total_results: 0 };
  return tmdbFetch<TmdbSearchResponse>(
    "/search/movie",
    {
      query: q,
      page,
      year: year ? String(year) : undefined,
      include_adult: "false",
    },
    language,
  );
}

export type TmdbDiscoverKind = "trending" | "popular" | "top_rated" | "recommendations";

/** Filmes em alta, populares, bem avaliados ou recomendados a partir de um filme. */
export async function getDiscoverMovies(
  kind: TmdbDiscoverKind,
  page = 1,
  language = "pt-BR",
  sourceId?: number,
): Promise<TmdbSearchResponse> {
  const safePage = Math.max(1, Math.min(Number(page) || 1, 20));
  switch (kind) {
    case "trending":
      return tmdbFetch<TmdbSearchResponse>("/trending/movie/week", { page: safePage }, language);
    case "popular":
      return tmdbFetch<TmdbSearchResponse>("/movie/popular", { page: safePage }, language);
    case "top_rated":
      return tmdbFetch<TmdbSearchResponse>("/movie/top_rated", { page: safePage }, language);
    case "recommendations": {
      if (!sourceId || !Number.isFinite(sourceId)) {
        return { page: 1, results: [], total_pages: 0, total_results: 0 };
      }
      return tmdbFetch<TmdbSearchResponse>(
        `/movie/${sourceId}/recommendations`,
        { page: safePage },
        language,
      );
    }
  }
}

export async function getPersonalizedDiscoverMovies(
  genreIds: number[],
  page = 1,
  language = "pt-BR",
): Promise<TmdbSearchResponse> {
  if (genreIds.length === 0) return getDiscoverMovies("popular", page, language);
  const safePage = Math.max(1, Math.min(Number(page) || 1, 20));
  return tmdbFetch<TmdbSearchResponse>(
    "/discover/movie",
    {
      with_genres: genreIds.join("|"),
      sort_by: "popularity.desc",
      "vote_count.gte": 50,
      include_adult: "false",
      page: safePage,
    },
    language,
  );
}

export async function getMovieDetails(tmdbId: number, language = "pt-BR"): Promise<TmdbMovieDetailNormalized> {
  const detail = await tmdbFetch<TmdbMovieDetail>(
    `/movie/${tmdbId}`,
    {
      append_to_response: "credits",
    },
    language,
  );

  const director =
    detail.credits?.crew?.find((person) => person.job === "Director" && person.name)?.name?.trim() ||
    null;

  const castNames = (detail.credits?.cast ?? [])
    .slice()
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999))
    .map((person) => person.name?.trim())
    .filter((name): name is string => Boolean(name))
    .slice(0, 8);

  return {
    ...detail,
    director,
    cast: castNames.length > 0 ? castNames.join(", ") : null,
  };
}

export function tmdbPoster(path: string | null | undefined, size: "w185" | "w342" | "w500" | "w780" | "original" = "w500"): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE}/${size}${path}`;
}

export function tmdbBackdrop(path: string | null | undefined, size: "w780" | "w1280" | "original" = "w1280"): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE}/${size}${path}`;
}

export const tmdbPosterUrl = tmdbPoster;
export const tmdbBackdropUrl = tmdbBackdrop;

export function parseYear(releaseDate: string | null | undefined): number | null {
  if (!releaseDate) return null;
  const y = Number(releaseDate.slice(0, 4));
  return Number.isFinite(y) && y > 1800 ? y : null;
}

export function normalizeMoviePayload(detail: TmdbMovieDetailNormalized) {
  return {
    tmdbId: detail.id,
    title: detail.title || detail.original_title || "Sem título",
    originalTitle: detail.original_title || null,
    overview: detail.overview || null,
    tagline: detail.tagline || null,
    posterPath: detail.poster_path || null,
    backdropPath: detail.backdrop_path || null,
    releaseDate: detail.release_date ? new Date(detail.release_date) : null,
    year: parseYear(detail.release_date),
    runtime: detail.runtime ?? null,
    originalLanguage: detail.original_language || null,
    tmdbVoteAverage: typeof detail.vote_average === "number" ? detail.vote_average : null,
    tmdbVoteCount: detail.vote_count ?? null,
    director: detail.director ?? null,
    cast: detail.cast ?? null,
  };
}

export function isTmdbConfigured(): boolean {
  return !!process.env.TMDB_API_KEY?.trim() && process.env.TMDB_API_KEY.trim().length > 10;
}
