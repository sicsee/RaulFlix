import Link from "next/link";
import { Bookmark, Plus } from "lucide-react";
import { getI18n } from "@/lib/locale";
import { listWatchlistPage, listDistinctGenres } from "@/server/movies";
import { MoviesFilters } from "@/components/movies-filters";
import { Pagination } from "@/components/pagination";
import { EmptyState } from "@/components/empty-state";
import { MovieCard } from "@/components/movie-card";
import { WatchlistRemoveButton } from "@/components/watchlist-remove-button";
import type { MovieSort } from "@/lib/types";
import { getCurrentSession } from "@/lib/auth";
import { tmdbPosterUrl } from "@/lib/tmdb-image";
import { SeriesWatchlistRemoveButton } from "@/components/series-watchlist-remove-button";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function spStr(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v || undefined;
}

export default async function WatchlistPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [{ locale, dict }, session] = await Promise.all([getI18n(), getCurrentSession()]);
  const sort = (spStr(sp.sort) as MovieSort) || "recent";

  const [data, genres] = await Promise.all([
    listWatchlistPage({
      q: spStr(sp.q),
      sort,
      genre: spStr(sp.genre),
      year: Number(spStr(sp.year)) || undefined,
      watchedBy: spStr(sp.watchedBy) === "ester" || spStr(sp.watchedBy) === "nicolas" ? spStr(sp.watchedBy) as "ester" | "nicolas" : undefined,
      page: Number(spStr(sp.page) || "1"),
      pageSize: 24,
    }),
    listDistinctGenres(),
  ]);

  const items = data.items;
  const totalPages = data.totalPages;
  const page = data.page;
  const totalLabel =
    locale === "pt"
      ? `${data.total} ${data.total === 1 ? "filme" : "filmes"}`
      : `${data.total} ${data.total === 1 ? "movie" : "movies"}`;
  const renderItem = (item: (typeof data.items)[number]) => {
    if (item.kind === "movie") {
      const movie = item.movie;
      return <div key={`movie-${movie.id}`} className="relative"><MovieCard movie={movie} locale={locale}/><WatchlistRemoveButton movieId={movie.id} profileSlugs={movie.entries.filter((entry) => entry.status === "WATCHLIST").filter((entry) => session?.role === "admin" || entry.profileSlug === session?.profile).map((entry) => entry.profileSlug)} label={dict.watchlist_page.remove} successLabel={locale === "pt" ? "Filme removido da watchlist." : "Movie removed from watchlist."} errorLabel={locale === "pt" ? "Não foi possível remover o filme da watchlist." : "Could not remove the movie from the watchlist."}/></div>;
    }
    const series = item.series;
    return <div key={`series-${series.id}`} className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.025]"><Link href={`/series/${series.id}`} className="group block"><div className="relative aspect-[2/3] overflow-hidden bg-white/5">{tmdbPosterUrl(series.posterPath, "w342") ? <img src={tmdbPosterUrl(series.posterPath, "w342")!} alt={series.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"/> : null}<span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-1 text-[10px] font-semibold text-white">{locale === "pt" ? "Série" : "Series"}</span></div><div className="space-y-1 p-3"><p className="truncate text-sm font-semibold">{series.name}</p><p className="text-xs text-white/45">{series.firstAirYear ?? "—"} · {locale === "pt" ? "Quero assistir" : "On watchlist"}</p></div></Link><SeriesWatchlistRemoveButton seriesId={series.id} profile={session?.profile ?? "nicolas"} label={dict.watchlist_page.remove} successLabel={locale === "pt" ? "Série removida da watchlist." : "Series removed from watchlist."} errorLabel={locale === "pt" ? "Não foi possível remover a série da watchlist." : "Could not remove series from watchlist."}/></div>;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="fade-rise flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--text-muted)]">
            {dict.nav.watchlist}
          </p>
          <div className="flex items-start gap-3 sm:items-center">
            <span className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[rgba(229,9,20,0.18)] sm:mt-0">
              <Bookmark size={20} />
            </span>
            <div className="min-w-0">
              <h1 className="font-display truncate text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {dict.watchlist_page.title}
              </h1>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
                {dict.watchlist_page.subtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-shrink-0 sm:items-end">
          {items.length > 0 ? (
            <p className="text-xs font-medium tracking-wide text-[var(--text-muted)]">
              {totalLabel}
            </p>
          ) : null}
        </div>
      </header>

      <div className="flex items-start justify-between gap-3">
        <Link
          href="/add?status=WATCHLIST"
          className="btn-primary inline-flex h-11 shrink-0 items-center justify-center gap-2 px-3.5 text-sm"
        >
          <Plus size={16} />
          <span>{dict.nav.addMovie}</span>
        </Link>
        <MoviesFilters
          locale={locale}
          genres={genres}
          basePath="/watchlist"
          initial={{
            q: spStr(sp.q) || "",
            genre: spStr(sp.genre) || "",
            year: spStr(sp.year) || "",
            sort,
          }}
        />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon="bookmark"
          title={dict.watchlist_page.emptyTitle}
          description={dict.watchlist_page.emptyBody}
          actionLabel={dict.watchlist_page.emptyCta}
          actionHref="/add?status=WATCHLIST"
        />
      ) : (
        <>
          <div className="stagger-grid -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
            {items.slice(0, 5).map((item) => <div key={`${item.kind}-${item.kind === "movie" ? item.movie.id : item.series.id}`} className="w-[42vw] min-w-[150px] max-w-[220px] shrink-0 snap-start md:w-[19vw] md:max-w-[240px]">{renderItem(item)}</div>)}
          </div>

          <Pagination
            basePath="/watchlist"
            page={page}
            totalPages={totalPages}
            searchParams={sp as Record<string, string | undefined>}
            previousLabel={locale === "pt" ? "Anterior" : "Previous"}
            nextLabel={locale === "pt" ? "Próxima" : "Next"}
          />
        </>
      )}
    </div>
  );
}
