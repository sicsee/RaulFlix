"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Film, Loader2, Plus, Sparkles, TrendingUp, Star } from "lucide-react";
import { tmdbPosterUrl } from "@/lib/tmdb-image";

type Movie = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date?: string;
  vote_average?: number;
  overview?: string;
};

type Kind = "recommendations" | "trending" | "popular" | "top_rated";

type Labels = {
  title: string;
  subtitle: string;
  forYou: string;
  trending: string;
  popular: string;
  topRated: string;
  add: string;
  empty: string;
  error: string;
  year: string;
};

const PT: Labels = {
  title: "Descobrir filmes",
  subtitle: "Sugestões para vocês e listas do que está em alta.",
  forYou: "Para vocês",
  trending: "Em alta",
  popular: "Populares",
  topRated: "Bem avaliados",
  add: "Adicionar",
  empty: "Nada por aqui ainda.",
  error: "Não foi possível carregar as sugestões.",
  year: "ano",
};

const EN: Labels = {
  title: "Discover movies",
  subtitle: "Suggestions for you and what's trending.",
  forYou: "For you",
  trending: "Trending",
  popular: "Popular",
  topRated: "Top rated",
  add: "Add",
  empty: "Nothing here yet.",
  error: "Couldn't load suggestions.",
  year: "year",
};

export function DiscoverStrip({
  locale,
  sourceTmdbId,
}: {
  locale: "pt" | "en";
  sourceTmdbId?: number | null;
}) {
  const labels = locale === "pt" ? PT : EN;
  const tabs: { kind: Kind; label: string; icon: typeof Sparkles }[] = [
    { kind: "recommendations", label: labels.forYou, icon: Sparkles },
    { kind: "trending", label: labels.trending, icon: TrendingUp },
    { kind: "popular", label: labels.popular, icon: Film },
    { kind: "top_rated", label: labels.topRated, icon: Star },
  ];

  const [kind, setKind] = useState<Kind>(sourceTmdbId ? "recommendations" : "trending");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    if (kind === "recommendations" && !sourceTmdbId) {
      setMovies([]);
      setLoading(false);
      setFailed(false);
      return;
    }
    const current = ++requestId.current;
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);

    const params = new URLSearchParams({ kind, lang: locale === "pt" ? "pt-BR" : "en-US" });
    if (kind === "recommendations" && sourceTmdbId) params.set("id", String(sourceTmdbId));

    fetch(`/api/tmdb/discover?${params}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("DISCOVER_FAILED");
        return res.json() as Promise<{ results?: Movie[] }>;
      })
      .then((data) => {
        if (current !== requestId.current) return;
        setMovies((data.results ?? []).slice(0, 12));
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === "AbortError") return;
        if (current !== requestId.current) return;
        setFailed(true);
        setMovies([]);
      })
      .finally(() => {
        if (current === requestId.current) setLoading(false);
      });

    return () => controller.abort();
  }, [kind, locale, sourceTmdbId]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--fg)] sm:text-2xl">
            {labels.title}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">{labels.subtitle}</p>
        </div>
        <Link
          href="/add"
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          {labels.add}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist">
        {tabs.map(({ kind: tabKind, label, icon: Icon }) => {
          const active = tabKind === kind;
          return (
            <button
              key={tabKind}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKind(tabKind)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-white/[0.02] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton aspect-[2/3] w-[112px] shrink-0 rounded-lg sm:w-[132px]" />
          ))}
        </div>
      ) : failed ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)]">
          {labels.error}
        </p>
      ) : movies.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)]">
          {labels.empty}
        </p>
      ) : (
        <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {movies.map((movie) => {
            const poster = tmdbPosterUrl(movie.poster_path, "w342");
            const year = movie.release_date?.slice(0, 4);
            return (
              <Link
                key={movie.id}
                href={`/add?tmdbId=${movie.id}`}
                className="group w-[112px] shrink-0 snap-start sm:w-[132px]"
                title={`${labels.add}: ${movie.title}`}
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] transition-transform duration-300 group-hover:-translate-y-1">
                  {poster ? (
                    <Image
                      src={poster}
                      alt={movie.title}
                      fill
                      sizes="132px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--muted)]">
                      <Film className="h-7 w-7" />
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-[#14120e] opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Plus className="h-4 w-4" />
                  </span>
                  {typeof movie.vote_average === "number" && movie.vote_average > 0 ? (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                      <Star className="h-2.5 w-2.5 fill-[var(--accent)] text-[var(--accent)]" />
                      {movie.vote_average.toFixed(1)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 line-clamp-2 text-[13px] font-medium leading-tight text-[var(--fg)]">
                  {movie.title}
                </p>
                {year ? <p className="mt-0.5 text-[11px] text-[var(--muted)]">{year}</p> : null}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
