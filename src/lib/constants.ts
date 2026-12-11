export const PROFILE_SLUGS = ["nicolas", "ester"] as const;
export type ProfileSlug = (typeof PROFILE_SLUGS)[number];

export const APP_NAME = "RaulFlix";
export const SESSION_COOKIE = "raulflix_session";
export const LOCALE_COOKIE = "raulflix_lang";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export const LOCALES = ["pt", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "pt";

export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";
export const TMDB_POSTER_SIZE = "w500";
export const TMDB_BACKDROP_SIZE = "w1280";
export const TMDB_PROFILE_SIZE = "w185";

export const PROFILE_COLORS: Record<ProfileSlug, string> = {
  nicolas: "#7C8CFF",
  ester: "#FF7EB3",
};

export function tmdbPosterUrl(path: string | null | undefined, size: string = TMDB_POSTER_SIZE) {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function tmdbBackdropUrl(path: string | null | undefined, size: string = TMDB_BACKDROP_SIZE) {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}
