"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search, SlidersHorizontal, X, ChevronDown } from "lucide-react";

type Props = {
  locale: string;
  basePath: string;
  genres: string[];
  showWatchedBy?: boolean;
  initial: {
    q: string;
    genre: string;
    year: string;
    sort: string;
    watchedBy?: string;
  };
};

export function MoviesFilters({ locale, basePath, genres, showWatchedBy = false, initial }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(initial.q);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPt = locale === "pt" || locale.startsWith("pt-");

  useEffect(() => {
    setQuery(initial.q);
  }, [initial.q]);

  useEffect(() => () => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
  }, []);

  const labels = {
    search: isPt ? "Buscar por título..." : "Search by title...",
    allGenres: isPt ? "Todos os gêneros" : "All genres",
    allYears: isPt ? "Todos os anos" : "All years",
    allProfiles: isPt ? "Qualquer perfil" : "Any profile",
    watchedBy: isPt ? "Quem assistiu" : "Watched by",
    nicolas: "Nicolas",
    ester: "Ester",
    sort: isPt ? "Ordenar" : "Sort",
    sortAdded: isPt ? "Adicionados recentemente" : "Recently added",
    sortTitle: isPt ? "Título (A–Z)" : "Title (A–Z)",
    sortYear: isPt ? "Ano" : "Year",
    sortRating: isPt ? "Maior nota" : "Top rated",
    sortWatched: isPt ? "Assistidos recentemente" : "Recently watched",
    clear: isPt ? "Limpar filtros" : "Clear filters",
    filters: isPt ? "Filtros" : "Filters",
    openFilters: isPt ? "Mostrar filtros" : "Show filters",
    closeFilters: isPt ? "Ocultar filtros" : "Hide filters",
  };

  function update(key: string, value: string) {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    const next = new URLSearchParams(sp.toString());
    if (key !== "q" && query !== initial.q) {
      if (query.trim()) next.set("q", query.trim());
      else next.delete("q");
    }
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => router.push(`${basePath}?${next.toString()}`));
  }

  function clearAll() {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    setQuery("");
    startTransition(() => router.push(basePath));
  }

  const currentYear = new Date().getFullYear();
  const years: number[] = [];
  for (let year = currentYear + 1; year >= 1950; year--) years.push(year);

  const hasFilters = !!(
    initial.q || initial.genre || initial.year || initial.watchedBy || (initial.sort && initial.sort !== "recent")
  );

  return (
    <div className="panel p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white/70">
          <SlidersHorizontal size={15} className="text-[#d7a85b]" />
          <span>{labels.filters}</span>
          {pending && <span className="ml-1 h-1.5 w-1.5 animate-pulse rounded-full bg-[#d7a85b]" />}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 text-xs font-medium text-white/75 transition hover:border-[#d7a85b]/25 hover:text-white md:hidden"
          >
            <span>{mobileOpen ? labels.closeFilters : labels.openFilters}</span>
            <ChevronDown size={14} className={`transition-transform ${mobileOpen ? "rotate-180" : ""}`} />
          </button>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs text-white/45 transition hover:bg-white/[0.05] hover:text-white"
          >
            <X size={13} />
            {labels.clear}
          </button>
        )}
        </div>
      </div>

      <div className={`${mobileOpen ? "grid" : "hidden md:grid"} gap-3 ${showWatchedBy
        ? "md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))]"
        : "md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]"}`
      }>
        <label className="relative block">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            type="text"
            value={query}
            placeholder={labels.search}
            onChange={(event) => {
              const value = event.target.value;
              setQuery(value);
              if (searchTimeout.current) clearTimeout(searchTimeout.current);
              searchTimeout.current = setTimeout(() => update("q", value), 350);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                if (searchTimeout.current) clearTimeout(searchTimeout.current);
                update("q", (event.target as HTMLInputElement).value);
              }
            }}
            className="input-base !pl-10"
          />
        </label>

        {showWatchedBy ? (
          <select
            value={initial.watchedBy ?? ""}
            onChange={(event) => update("watchedBy", event.target.value)}
            className="input-base select-base"
            aria-label={labels.watchedBy}
          >
            <option value="">{labels.allProfiles}</option>
            <option value="nicolas">{labels.nicolas}</option>
            <option value="ester">{labels.ester}</option>
          </select>
        ) : null}

        <select defaultValue={initial.genre} onChange={(event) => update("genre", event.target.value)} className="input-base select-base">
          <option value="">{labels.allGenres}</option>
          {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
        </select>

        <select defaultValue={initial.year} onChange={(event) => update("year", event.target.value)} className="input-base select-base">
          <option value="">{labels.allYears}</option>
          {years.map((year) => <option key={year} value={String(year)}>{year}</option>)}
        </select>

        <select defaultValue={initial.sort} onChange={(event) => update("sort", event.target.value)} className="input-base select-base" aria-label={labels.sort}>
          <option value="recent">{labels.sortAdded}</option>
          <option value="title_asc">{labels.sortTitle}</option>
          <option value="release_desc">{labels.sortYear}</option>
          <option value="rating_desc">{labels.sortRating}</option>
          <option value="watched_desc">{labels.sortWatched}</option>
        </select>
      </div>
    </div>
  );
}
