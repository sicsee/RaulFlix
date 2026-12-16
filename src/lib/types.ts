export type StatusFilter = "ALL" | "WATCHED" | "WATCHLIST";
export type MovieSort =
  | "recent"
  | "oldest"
  | "rating_desc"
  | "rating_asc"
  | "title_asc"
  | "title_desc"
  | "watched_desc"
  | "release_desc"
  | "release_asc"
  | "runtime_desc"
  | "runtime_asc";

export const WATCHLIST_STATUS = "WATCHLIST" as const;
export const WATCHED_STATUS = "WATCHED" as const;

export type ProfileSlug = "nicolas" | "ester";

export type MovieEntryDTO = {
  id: string;
  profileId: string;
  profileSlug: ProfileSlug;
  profileName: string;
  profileColor: string;
  avatarUrl: string | null;
  profile: {
    slug: ProfileSlug;
    name: string;
    avatarColor: string;
  };
  status: "WATCHED" | "WATCHLIST";
  rating: number | null;
  reviewText: string | null;
  watchedAt: string | null;
  favorited: boolean;
  // aliases for UI compatibility
  watchedDate: string | null;
  isFavorite: boolean;
};

export type MovieCardDTO = {
  id: string;
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  overview: string | null;
  tagline: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  releaseYear: number | null;
  runtime: number | null;
  originalLanguage: string | null;
  genres: { id: string; name: string; slug: string }[];
  tags: { id: string; name: string; color: string | null }[];
  entries: MovieEntryDTO[];
  coupleRating: number | null;
  avgRating?: number | null;
  createdAt: string;
  updatedAt: string;
};

export type MovieListItemDTO = MovieCardDTO;

export type SeriesCardDTO = {
  id: string;
  tmdbId: number;
  name: string;
  originalName?: string | null;
  overview: string | null;
  posterPath: string | null;
  backdropPath?: string | null;
  firstAirDate: string | null;
  firstAirYear: number | null;
  voteAverage?: number | null;
  entries: Array<Pick<MovieEntryDTO, "profileSlug" | "profileName" | "status" | "rating" | "reviewText" | "isFavorite">>;
  coupleRating: number | null;
  createdAt: string;
  updatedAt: string;
};

export type WatchlistItemDTO =
  | { kind: "movie"; movie: MovieCardDTO }
  | { kind: "series"; series: SeriesCardDTO };
