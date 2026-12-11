import Link from "next/link";
import { Plus, Film } from "lucide-react";
import { getI18n } from "@/lib/locale";
import { listMovies, listDistinctGenres } from "@/server/movies";
import { listTags } from "@/server/tags";
import type { MovieSort } from "@/lib/types";
import { MovieCard } from "@/components/movie-card";
import { MoviesFilters } from "@/components/movies-filters";
import { Pagination } from "@/components/pagination";

export const dynamic = "force-dynamic";

type SearchParams = { [key: string]: string | string[] | undefined };

const SORTS: Record<string, MovieSort> = {
  recent: "recent",
  added: "recent",
  title: "title_asc",
  title_asc: "title_asc",
  title_desc: "title_desc",
  year: "release_desc",
  release_desc: "release_desc",
  rating: "rating_desc",
  rating_desc: "rating_desc",
  watched: "watched_desc",
  watched_desc: "watched_desc",
};

export default async function MoviesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const { t, locale } = await getI18n();

  const rawSort = typeof sp.sort === "string" ? sp.sort : "recent";
  const sort = SORTS[rawSort] ?? "recent";
  const rawWatchedBy = typeof sp.watchedBy === "string" ? sp.watchedBy : "";
  const watchedBy: "nicolas" | "ester" | undefined = rawWatchedBy === "nicolas" || rawWatchedBy === "ester"
    ? rawWatchedBy as "nicolas" | "ester"
    : undefined;
  const filters = {
    q: typeof sp.q === "string" ? sp.q : undefined,
    genre: typeof sp.genre === "string" ? sp.genre : undefined,
    year:
      typeof sp.year === "string" && sp.year.trim() !== "" && Number.isFinite(Number(sp.year))
        ? Number(sp.year)
        : undefined,
    sort,
    tag: typeof sp.tag === "string" ? sp.tag : undefined,
    watchedBy,
    page: typeof sp.page === "string" ? Number(sp.page) : 1,
    pageSize: 24,
  };

  const [{ items, total, page, pageSize }, genres, tags] = await Promise.all([
    listMovies({ ...filters, status: "WATCHED" }),
    listDistinctGenres(),
    listTags(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <header className="page-header flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">{t.nav.movies}</p>
          <h1 className="font-display mt-3 text-[clamp(2rem,4.5vw,3.4rem)] font-bold tracking-[-0.03em] text-[#f5f1ea]">
            {t.movies_page.title}
          </h1>
          <p className="mt-2 text-sm text-white/45">
            {total} {t.movies_page.countLabel}
          </p>
        </div>
        <Link
          href="/add"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#e6b15c] px-5 py-3 text-sm font-semibold text-[#120f0a] shadow-[0_8px_24px_rgba(230,177,92,0.18)] transition hover:bg-[#f0c06f]"
        >
          <Plus size={16} />
          {t.nav.addMovie}
        </Link>
      </header>

      <MoviesFilters
        locale={locale}
        genres={genres}
        tags={tags.map((tag) => ({ id: tag.id, name: tag.name, color: tag.color }))}
        basePath="/movies"
        showWatchedBy
        initial={{
          q: filters.q || "",
          genre: filters.genre || "",
          year: filters.year != null ? String(filters.year) : "",
          sort,
          tag: filters.tag || "",
          watchedBy: filters.watchedBy || "",
        }}
      />

      {items.length === 0 ? (
        <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-white/25 ring-1 ring-white/[0.06]">
            <Film size={24} />
          </div>
          <p className="font-display text-xl font-semibold text-[#f5f1ea]">{t.movies_page.noMovies}</p>
          <p className="mt-2 max-w-sm text-sm text-white/45">{t.movies_page.noMoviesDesc}</p>
          <Link
            href="/add"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#e6b15c] px-5 py-2.5 text-sm font-semibold text-[#120f0a] transition hover:bg-[#f0c06f]"
          >
            <Plus size={15} />
            {t.nav.addMovie}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {items.map((movie, index) => (
            <MovieCard key={movie.id} movie={movie} locale={locale} priority={index < 4} />
          ))}
        </div>
      )}

      <Pagination
        basePath="/movies"
        page={page}
        totalPages={totalPages}
        searchParams={sp as Record<string, string | undefined>}
        previousLabel={locale === "pt" ? "Anterior" : "Previous"}
        nextLabel={locale === "pt" ? "Próxima" : "Next"}
      />
    </div>
  );
}
