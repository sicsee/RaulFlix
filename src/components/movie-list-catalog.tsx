"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, Search, Star } from "lucide-react";
import { useMemo, useState } from "react";
import type { CuratedMovie, CuratedMovieListSlug } from "@/lib/movie-lists";
import { SaveCuratedListButton } from "@/components/save-curated-list-button";

type Props = {
  list: { slug: CuratedMovieListSlug; title: string; description: string; movies: CuratedMovie[] };
  profile: { slug: "nicolas" | "ester"; name: string };
  saved: boolean;
  watchedIds: number[];
  percent: number;
  locale: "pt" | "en";
  catalogUpdatedAt: string | null;
};

export function MovieListCatalog({ list, profile, saved, watchedIds, percent, locale, catalogUpdatedAt }: Props) {
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(30);
  const isPt = locale === "pt";
  const watched = useMemo(() => new Set(watchedIds), [watchedIds]);
  const filteredMovies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale === "pt" ? "pt-BR" : "en-US");
    return query ? list.movies.filter((movie) => movie.title.toLocaleLowerCase(locale === "pt" ? "pt-BR" : "en-US").includes(query)) : list.movies;
  }, [list.movies, locale, search]);
  const visibleMovies = filteredMovies.slice(0, visibleCount);
  const backHref = `/lists?profile=${profile.slug}`;

  return (
    <div className="space-y-7 pb-10">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm text-white/50 transition hover:text-white"><ArrowLeft className="h-4 w-4" />{isPt ? "Todas as listas" : "All lists"}</Link>
      <section className="rounded-3xl border border-white/[0.08] bg-[#14161a] p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.2em] text-[#E8C97A]">{isPt ? "Lista RaulFlix" : "RaulFlix list"}</p><h1 className="font-display mt-2 text-3xl font-semibold tracking-[-.03em] text-white sm:text-4xl">{list.title}</h1><p className="mt-2 text-sm leading-relaxed text-white/50">{list.description}</p><p className="mt-3 text-xs text-white/35">{list.movies.length} {isPt ? "filmes · perfil" : "films · profile"} {profile.name}</p></div>
          <SaveCuratedListButton listKey={list.slug} profileSlug={profile.slug} initialSaved={saved} locale={locale} />
        </div>
        <div className="mt-6 flex items-center justify-between gap-3"><div className="text-xs text-white/55">{isPt ? "Seu progresso" : "Your progress"}<span className="ml-2 text-white/75">{watched.size}/{list.movies.length} {isPt ? "assistidos" : "watched"}</span></div><span className="text-sm font-semibold tabular-nums text-[#E8C97A]">{percent}%</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-[#c9a96e] to-[#f1d18b]" style={{ width: `${percent}%` }} /></div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-white/40">{isPt ? "Catálogo" : "Catalog"}</p><h2 className="font-display mt-1 text-2xl font-semibold text-white">{isPt ? "Filmes da lista" : "Films in this list"}</h2></div>
        <label className="relative block w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" /><input value={search} onChange={(event) => { setSearch(event.target.value); setVisibleCount(30); }} placeholder={isPt ? "Buscar nesta lista" : "Search this list"} className="h-11 w-full rounded-xl border border-white/10 bg-[#14161a] pl-10 pr-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#C9A96E]/45" /></label>
      </div>

      {visibleMovies.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-white/50">{isPt ? "Nenhum filme encontrado nessa busca." : "No films match this search."}</div> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 xl:grid-cols-6">
          {visibleMovies.map((movie, index) => {
            const isWatched = watched.has(movie.id);
            return <Link key={movie.id} href={`/movies/tmdb/${movie.id}`} className="group overflow-hidden rounded-xl border border-white/[0.07] bg-[#15171b] transition hover:border-white/15 hover:bg-white/[0.04]">
              <div className="relative aspect-[2/3] bg-black/30">
                {movie.posterPath ? <Image src={`https://image.tmdb.org/t/p/w342${movie.posterPath}`} alt={movie.title} fill sizes="(max-width: 640px) 48vw, (max-width: 1024px) 30vw, 17vw" className="object-cover transition duration-300 group-hover:scale-[1.025]" /> : <div className="grid h-full place-items-center p-3 text-center text-sm text-white/45">{movie.title}</div>}
                {isWatched ? <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-[#8AB79B] text-[#111713] shadow"><Check className="h-4 w-4" /></span> : null}
                <span className="absolute left-2 top-2 rounded-md bg-black/65 px-2 py-1 text-[10px] font-semibold tabular-nums text-white/80">{index + 1}</span>
              </div>
              <div className="p-3"><p className="line-clamp-2 min-h-10 text-sm font-medium leading-snug text-white">{movie.title}</p><div className="mt-2 flex items-center justify-between gap-2 text-xs text-white/40"><span>{movie.releaseYear ?? "—"}</span>{movie.rating != null ? <span className="inline-flex items-center gap-1 text-[#E8C97A]"><Star className="h-3 w-3 fill-current" />{movie.rating.toLocaleString(locale === "pt" ? "pt-BR" : "en-US", { maximumFractionDigits: 1 })}</span> : null}</div></div>
            </Link>;
          })}
        </div>
      )}
      {visibleCount < filteredMovies.length ? <div className="flex justify-center"><button type="button" onClick={() => setVisibleCount((count) => count + 30)} className="min-h-11 rounded-xl border border-white/10 px-5 text-sm text-white/70 transition hover:bg-white/[0.05]">{isPt ? `Carregar mais (${filteredMovies.length - visibleCount})` : `Load more (${filteredMovies.length - visibleCount})`}</button></div> : null}
      {catalogUpdatedAt ? <p className="text-center text-[11px] text-white/35">{isPt ? "Lista atualizada em" : "List updated on"} {new Intl.DateTimeFormat(isPt ? "pt-BR" : "en-US", { dateStyle: "medium" }).format(new Date(catalogUpdatedAt))}</p> : null}
    </div>
  );
}
