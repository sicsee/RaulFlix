export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export function tmdbImage(
  path: string | null | undefined,
  size: "w185" | "w342" | "w500" | "w780" | "original" = "w500",
) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${TMDB_IMAGE_BASE}/${size}${clean}`;
}

export function tmdbPosterUrl(
  path: string | null | undefined,
  size: string = "w500",
) {
  return tmdbImage(path, size as "w500");
}

export function tmdbBackdropUrl(
  path: string | null | undefined,
  size: string = "w1280",
) {
  return tmdbImage(path, size as "w780");
}
