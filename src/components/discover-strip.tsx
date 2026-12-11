"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Clapperboard,
  ChevronLeft,
  ChevronRight,
  Film,
  Flame,
  Loader2,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/tmdb-image";
import { Modal } from "@/components/ui/modal";

type Movie = {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  overview?: string;
};

type MovieDetails = {
  title: string;
  originalTitle?: string | null;
  overview?: string | null;
  releaseDate?: string | null;
  runtime?: number | null;
  genres?: string[];
  posterUrl?: string | null;
  backdropUrl?: string | null;
  voteAverage?: number | null;
};

type Kind = "recommendations" | "trending" | "popular" | "top_rated";

type Labels = {
  title: string;
  subtitle: string;
  forYou: string;
  trending: string;
  popular: string;
  topRated: string;
  empty: string;
  error: string;
  source: string;
  previous: string;
  next: string;
  page: string;
  detailsLoading: string;
  detailsError: string;
  addMovie: string;
  noOverview: string;
  runtime: string;
  minutes: string;
};

const LABELS: Record<string, Labels> = {
  "pt-BR": {
    title: "Filmes sugeridos",
    subtitle: "Sugestões automáticas com base no que vocês curtiram.",
    forYou: "Para vocês",
    trending: "Em alta",
    popular: "Populares",
    topRated: "Aclamados",
    empty: "Nenhuma sugestão por aqui agora.",
    error: "Não foi possível carregar as sugestões agora.",
    source: "TMDB",
    previous: "Anterior",
    next: "Próxima",
    page: "Página",
    detailsLoading: "Carregando detalhes...",
    detailsError: "Não foi possível carregar os detalhes completos.",
    addMovie: "Adicionar filme",
    noOverview: "Sinopse indisponível.",
    runtime: "Duração",
    minutes: "min",
  },
  en: {
    title: "Suggested movies",
    subtitle: "Automatic picks based on the movies you enjoyed.",
    forYou: "For you",
    trending: "Trending",
    popular: "Popular",
    topRated: "Acclaimed",
    empty: "No suggestions here right now.",
    error: "Could not load suggestions right now.",
    source: "TMDB",
    previous: "Previous",
    next: "Next",
    page: "Page",
    detailsLoading: "Loading details...",
    detailsError: "Could not load full movie details.",
    addMovie: "Add movie",
    noOverview: "Overview unavailable.",
    runtime: "Runtime",
    minutes: "min",
  },
};

type Tab = {
  kind: Kind;
  labelKey: keyof Pick<Labels, "forYou" | "trending" | "popular" | "topRated">;
  icon: typeof Sparkles;
};

const TABS: Tab[] = [
  { kind: "recommendations", labelKey: "forYou", icon: Sparkles },
  { kind: "trending", labelKey: "trending", icon: Flame },
  { kind: "popular", labelKey: "popular", icon: Clapperboard },
  { kind: "top_rated", labelKey: "topRated", icon: Trophy },
];

function SkeletonCard() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[2/3] w-full rounded-2xl bg-white/[0.06] ring-1 ring-white/[0.04]" />
      <div className="mt-3 h-3 w-4/5 rounded-full bg-white/[0.07]" />
      <div className="mt-2 h-2.5 w-1/3 rounded-full bg-white/[0.05]" />
    </div>
  );
}

export function DiscoverStrip({ locale }: { locale: string }) {
  const t = LABELS[locale] ?? LABELS["pt-BR"];
  const [kind, setKind] = useState<Kind>("recommendations");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [movieDetails, setMovieDetails] = useState<MovieDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(false);
  const detailAbortRef = useRef<AbortController | null>(null);
  const activeRef = useRef(0);

  function closeDetails() {
    detailAbortRef.current?.abort();
    detailAbortRef.current = null;
    setSelectedMovie(null);
    setMovieDetails(null);
    setDetailsLoading(false);
  }

  async function openDetails(movie: Movie) {
    detailAbortRef.current?.abort();
    const controller = new AbortController();
    detailAbortRef.current = controller;
    setSelectedMovie(movie);
    setMovieDetails(null);
    setDetailsError(false);
    setDetailsLoading(true);
    try {
      const lang = locale === "en" ? "en-US" : "pt-BR";
      const response = await fetch(`/api/tmdb/movie?id=${movie.id}&lang=${lang}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({})) as { movie?: MovieDetails };
      if (!response.ok || !data.movie) throw new Error("DETAILS_FAILED");
      setMovieDetails(data.movie);
    } catch (cause) {
      if ((cause as Error).name !== "AbortError") setDetailsError(true);
    } finally {
      if (detailAbortRef.current === controller) {
        detailAbortRef.current = null;
        setDetailsLoading(false);
      }
    }
  }

  useEffect(() => {
    const reqId = ++activeRef.current;
    const controller = new AbortController();

    async function run() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ kind });
        params.set("page", String(page));
        params.set("lang", locale === "en" ? "en-US" : "pt-BR");
        const res = await fetch(`/api/tmdb/discover?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || `HTTP_${res.status}`);
        }
        const data = (await res.json()) as { movies?: Movie[]; hasMore?: boolean };
        if (reqId !== activeRef.current) return;
        setMovies(Array.isArray(data.movies) ? data.movies : []);
        setHasMore(data.hasMore === true);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        if (reqId !== activeRef.current) return;
        setError((e as Error).message || "error");
        setMovies([]);
        setHasMore(false);
      } finally {
        if (reqId === activeRef.current) setLoading(false);
      }
    }

    void run();
    return () => controller.abort();
  }, [kind, locale, page]);

  return (
    <section className="space-y-5 sm:space-y-6" aria-labelledby="discover-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 text-[var(--muted)]">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <p className="label">{t.title}</p>
            </div>
            <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              {t.source}
            </span>
          </div>
          <h2
            id="discover-title"
            className="font-display text-[1.7rem] font-semibold tracking-tight text-[var(--fg)] sm:text-3xl"
          >
            {t.title}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
            {t.subtitle}
          </p>
        </div>

      </div>

      <div
        className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        role="tablist"
        aria-label={t.title}
      >
        {TABS.map((tab) => {
          const active = kind === tab.kind;
          const Icon = tab.icon;
          return (
            <button
              key={tab.kind}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setPage(1);
                setHasMore(false);
                setKind(tab.kind);
              }}
              className={[
                "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-medium transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40",
                active
                  ? "border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)] shadow-[0_0_0_1px_rgba(232,160,112,0.08)]"
                  : "border-[var(--border)] bg-white/[0.02] text-[var(--muted)] hover:border-[var(--border-hover)] hover:bg-white/[0.05] hover:text-[var(--fg)]",
              ].join(" ")}
            >
              <Icon
                className={[
                  "h-3.5 w-3.5 transition-colors duration-200",
                  active ? "text-[var(--accent)]" : "text-[var(--muted)]",
                ].join(" ")}
                aria-hidden="true"
              />
              <span>{t[tab.labelKey]}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/15 bg-red-500/[0.06] px-4 py-4 text-sm text-red-200/90">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10">
            <Film className="h-4 w-4 text-red-200/80" aria-hidden="true" />
          </span>
          <p className="leading-relaxed">
            {t.error}{" "}
            <span className="text-red-200/55">({error})</span>
          </p>
        </div>
      ) : movies.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white/[0.02] px-5 py-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.04] text-[var(--muted)]">
            <Clapperboard className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--muted)]">{t.empty}</p>
        </div>
      ) : (
        <div
          key={kind}
          className="stagger grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 md:grid-cols-4 lg:grid-cols-5"
        >
          {movies.map((movie) => {
            const poster = tmdbPosterUrl(movie.poster_path, "w342");
            const year = movie.release_date ? movie.release_date.slice(0, 4) : null;
            const rating =
              typeof movie.vote_average === "number" && movie.vote_average > 0
                ? movie.vote_average.toFixed(1)
                : null;

            return (
              <button
                key={movie.id}
                type="button"
                onClick={() => void openDetails(movie)}
                aria-haspopup="dialog"
                className="group block min-w-0 rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/45"
                title={movie.title}
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-white/[0.06] transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:ring-white/[0.14] group-hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] group-focus-visible:-translate-y-1 group-focus-visible:ring-white/[0.14]">
                  {poster ? (
                    <Image
                      src={poster}
                      alt={movie.title}
                      fill
                      sizes="(max-width: 640px) 46vw, (max-width: 768px) 31vw, (max-width: 1024px) 23vw, 18vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-white/[0.04] to-transparent text-[var(--muted)]">
                      <Film className="h-8 w-8 opacity-50" aria-hidden="true" />
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-100" />

                  {rating ? (
                    <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium text-amber-100/95 ring-1 ring-white/10 backdrop-blur-sm">
                      <Star className="h-3 w-3 fill-amber-300 text-amber-300" aria-hidden="true" />
                      <span>{rating}</span>
                    </div>
                  ) : null}

                </div>

                <div className="mt-2.5 px-0.5">
                  <p className="line-clamp-2 text-[13px] font-medium leading-snug text-[var(--fg)] transition-colors duration-200 group-hover:text-white">
                    {movie.title}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--muted)]">
                    {year ? <span>{year}</span> : <span className="opacity-0">—</span>}
                    {year && rating ? (
                      <span className="h-0.5 w-0.5 rounded-full bg-[var(--muted)]/60" aria-hidden="true" />
                    ) : null}
                    {rating ? (
                      <span className="inline-flex items-center gap-1 sm:hidden">
                        <Star className="h-2.5 w-2.5 fill-amber-300/90 text-amber-300/90" aria-hidden="true" />
                        {rating}
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {page > 1 || hasMore ? (
        <nav className="flex items-center justify-between gap-3 pt-1" aria-label={locale.startsWith("pt") ? "Paginação das sugestões" : "Suggestions pagination"}>
          <button
            type="button"
            onClick={() => {
              setHasMore(false);
              setPage((current) => Math.max(1, current - 1));
            }}
            disabled={loading || page <= 1}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-white/[0.025] px-3 text-sm text-[var(--fg)] transition-colors hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.previous}</span>
          </button>
          <span className="text-xs tabular-nums text-[var(--muted)]" aria-live="polite">
            {t.page} {page}
          </span>
          <button
            type="button"
            onClick={() => {
              setHasMore(false);
              setPage((current) => current + 1);
            }}
            disabled={loading || !hasMore}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-white/[0.025] px-3 text-sm text-[var(--fg)] transition-colors hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
          >
            <span>{t.next}</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      ) : null}

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]" aria-live="polite">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{locale === "pt-BR" ? "Carregando sugestões..." : "Loading suggestions..."}</span>
        </div>
      ) : null}

      <Modal
        open={Boolean(selectedMovie)}
        onClose={closeDetails}
        title={movieDetails?.title ?? selectedMovie?.title}
        description={movieDetails?.originalTitle && movieDetails.originalTitle !== movieDetails.title ? movieDetails.originalTitle : undefined}
        size="lg"
      >
        {selectedMovie ? (
          <div className="space-y-5">
            <div className="relative -mx-5 -mt-5 h-36 overflow-hidden sm:-mx-6 sm:-mt-5 sm:h-48">
              {(movieDetails?.backdropUrl || tmdbBackdropUrl(selectedMovie.backdrop_path, "w1280")) ? (
                <Image
                  src={movieDetails?.backdropUrl || tmdbBackdropUrl(selectedMovie.backdrop_path, "w1280")!}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, 672px"
                  className="object-cover object-[center_35%] opacity-50"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/25 to-black/10" />
            </div>

            <div className="relative -mt-20 flex flex-col gap-5 sm:-mt-24 sm:flex-row sm:items-end">
              <div className="relative mx-auto aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#0e0d0c] shadow-[0_14px_40px_rgba(0,0,0,.45)] sm:mx-0 sm:w-36">
                {(movieDetails?.posterUrl || tmdbPosterUrl(selectedMovie.poster_path, "w500")) ? (
                  <Image
                    src={movieDetails?.posterUrl || tmdbPosterUrl(selectedMovie.poster_path, "w500")!}
                    alt={movieDetails?.title ?? selectedMovie.title}
                    fill
                    sizes="144px"
                    className="object-cover"
                  />
                ) : <Film className="absolute inset-0 m-auto h-8 w-8 text-white/30" aria-hidden="true" />}
              </div>

              <div className="min-w-0 flex-1 pb-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-white/60 sm:justify-start">
                  {selectedMovie.release_date?.slice(0, 4) ? <span>{selectedMovie.release_date.slice(0, 4)}</span> : null}
                  {(movieDetails?.runtime ?? 0) > 0 ? <span>· {t.runtime}: {movieDetails!.runtime} {t.minutes}</span> : null}
                  {(movieDetails?.voteAverage ?? selectedMovie.vote_average ?? 0) > 0 ? (
                    <span className="inline-flex items-center gap-1 text-amber-200"><Star className="h-3.5 w-3.5 fill-current" />{(movieDetails?.voteAverage ?? selectedMovie.vote_average)!.toFixed(1)}</span>
                  ) : null}
                </div>
                {movieDetails?.genres?.length ? (
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                    {movieDetails.genres.map((genre) => <span key={genre} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] text-white/65">{genre}</span>)}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="min-h-14 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
              {detailsLoading ? (
                <p className="inline-flex items-center gap-2 text-sm text-white/50"><Loader2 className="h-4 w-4 animate-spin" />{t.detailsLoading}</p>
              ) : detailsError ? (
                <p className="text-sm text-amber-100/75">{t.detailsError}</p>
              ) : (
                <p className="text-sm leading-relaxed text-white/75">{movieDetails?.overview || selectedMovie.overview || t.noOverview}</p>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-white/[0.07] pt-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={closeDetails} className="min-h-11 rounded-xl px-4 text-sm text-white/60 transition hover:bg-white/[0.05] hover:text-white">
                {locale.startsWith("pt") ? "Fechar" : "Close"}
              </button>
              <Link href={`/add?tmdbId=${selectedMovie.id}`} className="btn-primary inline-flex min-h-11 items-center justify-center gap-2 px-5 text-sm font-semibold">
                <Sparkles className="h-4 w-4" />{t.addMovie}
              </Link>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
