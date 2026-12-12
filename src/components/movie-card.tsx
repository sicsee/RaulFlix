import Link from "next/link";
import Image from "next/image";
import { Star, Heart } from "lucide-react";
import { formatRating, formatRuntime } from "@/lib/utils";
import { tmdbPosterUrl } from "@/lib/tmdb-image";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { MovieCardDTO } from "@/lib/types";
import { ProfileAvatar } from "@/components/profile-avatar";

type Entry = {
  profile: { slug: string; name: string; avatarColor: string | null };
  avatarUrl?: string | null;
  status: "WATCHED" | "WATCHLIST";
  rating: string | number | null;
};

type Movie = {
  id: string;
  title: string;
  posterPath: string | null;
  releaseYear: number | null;
  runtime: number | null;
  coupleRating: string | number | null;
  entries: Entry[];
};

type MovieCardMovie = Movie | MovieCardDTO;

export function MovieCard({
  movie,
  locale,
  priority = false,
}: {
  movie: MovieCardMovie;
  locale: Locale;
  priority?: boolean;
}) {
  const dict = getDictionary(locale);
  const poster = tmdbPosterUrl(movie.posterPath, "w500");
  const watchedBy = movie.entries.filter((e) => e.status === "WATCHED");
  return (
    <Link
      href={`/movies/${movie.id}`}
      className="group flex flex-col gap-2.5 rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      <div className="poster-card aspect-[2/3] w-full overflow-hidden rounded-[4px] bg-[var(--bg-elevated)]">
        {poster ? (
          <Image
            src={poster}
            alt={movie.title}
            fill
            priority={priority}
            unoptimized
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] group-hover:brightness-[1.03]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-4 text-center text-xs text-[var(--fg-muted)]">
            {dict.common.noPoster}
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex items-end justify-between gap-2 p-2.5 pt-12" style={{ background: "linear-gradient(to top, rgba(10,10,10,0.85) 0%, rgba(10,10,10,0.35) 55%, transparent 100%)" }}>
          <div className="flex items-center gap-1">
            {watchedBy.map((e) => (
              <ProfileAvatar
                key={e.profile.slug}
                slug={e.profile.slug}
                name={e.profile.name}
                color={e.profile.avatarColor}
                imageUrl={e.avatarUrl}
                className="h-[22px] w-[22px] ring-2 ring-black/30"
              />
            ))}
            {movie.entries.some((e) => e.status === "WATCHLIST") && watchedBy.length === 0 && (
              <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white/10 text-white ring-2 ring-black/20 backdrop-blur-sm">
                <Heart className="h-2.5 w-2.5" />
              </span>
            )}
          </div>
          {movie.coupleRating !== null && (
            <span className="rating-pill text-[10px] font-semibold tracking-[0.01em] text-[var(--fg)] shadow-sm backdrop-blur-sm">
              <Star className="h-2.5 w-2.5 fill-[var(--accent-gold)] text-[var(--accent-gold)]" />
              {formatRating(movie.coupleRating)}
            </span>
          )}
        </div>
      </div>
      <div className="space-y-0.5 px-0.5">
        <p className="line-clamp-2 font-display text-[15px] font-medium leading-[1.3] tracking-[-0.005em] text-[var(--fg)] transition-colors duration-200 group-hover:text-[var(--accent-cream)]">
          {movie.title}
        </p>
        <p className="font-mono text-[11px] tracking-[0.01em] text-[var(--fg-muted)]">
          {[movie.releaseYear, movie.runtime ? formatRuntime(movie.runtime) : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </Link>
  );
}

export function MovieCardSkeleton() {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="skeleton aspect-[2/3] w-full rounded-[4px]" />
      <div className="space-y-2 px-0.5">
        <div className="skeleton h-4 w-[85%] rounded" />
        <div className="skeleton h-3 w-[45%] rounded" />
      </div>
    </div>
  );
}
