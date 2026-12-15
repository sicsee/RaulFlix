"use client";

import Image from "next/image";
import Link from "next/link";
import { Bookmark, Check, List, Sparkles } from "lucide-react";
import { useState } from "react";
import type { CuratedMovieListSlug } from "@/lib/movie-lists";
import { SaveCuratedListButton } from "@/components/save-curated-list-button";

type CoverMovie = { id: number; title: string; posterPath: string | null; backdropPath: string | null; releaseYear: number | null; rating: number | null };
type MovieListCard = { slug: CuratedMovieListSlug; title: string; description: string; movieCount: number; watchedCount: number; percent: number; covers: CoverMovie[] };

type Props = {
  lists: MovieListCard[];
  profile: { slug: "nicolas" | "ester"; name: string };
  isAdmin: boolean;
  savedListKeys: CuratedMovieListSlug[];
  catalogUpdatedAt: string | null;
  catalogReady: boolean;
  locale: "pt" | "en";
};

export function CuratedMovieLists({ lists, profile, isAdmin, savedListKeys, catalogUpdatedAt, catalogReady, locale }: Props) {
  const [saved, setSaved] = useState(() => new Set(savedListKeys));
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const isPt = locale === "pt";
  const visibleLists = lists.filter((item) => !showSavedOnly || saved.has(item.slug));

  function switchProfile(nextProfile: "nicolas" | "ester") {
    if (nextProfile === profile.slug) return;
    window.location.href = `/lists?profile=${nextProfile}`;
  }

  return (
    <div className="space-y-8 pb-10">
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-[#131518] px-5 py-8 sm:px-8 sm:py-10">
        <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#c9a96e]/[0.07] blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.22em] text-[#C9A96E]"><List className="h-4 w-4" /> RaulFlix · {isPt ? "Coleções" : "Collections"}</p>
            <h1 className="font-display mt-3 text-4xl font-semibold tracking-[-.035em] text-[#F5F1EB] sm:text-5xl">{isPt ? "Listas para descobrir" : "Lists to explore"}</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/55">{isPt ? "Dez coleções para encontrar o próximo filme. Abra uma para ver os títulos e acompanhe quanto já assistiu." : "Ten collections to find your next movie. Open one to browse titles and track what you have watched."}</p>
          </div>
          {isAdmin ? <div className="flex self-start rounded-xl border border-white/10 bg-black/20 p-1 sm:self-auto">
            {(["nicolas", "ester"] as const).map((slug) => <button key={slug} type="button" onClick={() => switchProfile(slug)} className={`rounded-lg px-3 py-2 text-xs capitalize transition ${profile.slug === slug ? "bg-white/10 text-white" : "text-white/45 hover:text-white"}`}>{slug}</button>)}
          </div> : <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/60">{profile.name}</span>}
        </div>
      </section>

      {!catalogReady ? <section className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-10 text-center">
        <h2 className="font-display text-xl font-semibold text-white">{isPt ? "O catálogo está pronto para ser atualizado" : "The catalog is ready to be updated"}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-white/50">{isPt ? "Gere as listas uma vez para preencher as capas e os filmes. Depois, você pode atualizar o catálogo semanalmente." : "Generate the lists once to fill in the covers and movies. You can refresh the catalog weekly afterward."}</p>
      </section> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-white/40">{isPt ? "Catálogo curado" : "Curated catalog"}</p><h2 className="font-display mt-1 text-2xl font-semibold text-white">{isPt ? "Escolha uma lista" : "Pick a list"}</h2></div>
        <div className="flex items-center gap-3">
          {catalogUpdatedAt ? <span className="hidden text-[11px] text-white/35 sm:block">{isPt ? "Atualizado em" : "Updated"} {new Intl.DateTimeFormat(isPt ? "pt-BR" : "en-US", { dateStyle: "medium" }).format(new Date(catalogUpdatedAt))}</span> : null}
          <div className="flex rounded-xl border border-white/10 bg-white/[0.02] p-1">
            <button type="button" onClick={() => setShowSavedOnly(false)} className={`rounded-lg px-3 py-2 text-xs ${!showSavedOnly ? "bg-white/10 text-white" : "text-white/50"}`}>{isPt ? "Todas" : "All"}</button>
            <button type="button" onClick={() => setShowSavedOnly(true)} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs ${showSavedOnly ? "bg-white/10 text-white" : "text-white/50"}`}><Bookmark className="h-3.5 w-3.5" />{isPt ? "Salvas" : "Saved"}<span className="tabular-nums">{saved.size}</span></button>
          </div>
        </div>
      </div>

      {visibleLists.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-white/50">{isPt ? "Você ainda não salvou nenhuma lista." : "You have not saved any lists yet."}</div> : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleLists.map((movieList, index) => {
            const isSaved = saved.has(movieList.slug);
            return (
              <article key={movieList.slug} className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#14161a] transition hover:border-white/[0.13]">
                <Link href={`/lists/${movieList.slug}?profile=${profile.slug}`} className="group relative block h-36 overflow-hidden bg-[#1a1c20] sm:h-44" aria-label={`${isPt ? "Abrir lista" : "Open list"}: ${movieList.title}`}>
                  <div className="absolute inset-0 grid grid-cols-4 gap-px opacity-85 transition duration-500 group-hover:scale-[1.025] group-hover:opacity-100">
                    {movieList.covers.slice(0, 4).map((movie) => <div key={movie.id} className="relative overflow-hidden bg-white/[0.03]">{movie.posterPath ? <Image src={`https://image.tmdb.org/t/p/w342${movie.posterPath}`} alt="" fill sizes="(max-width: 768px) 25vw, 15vw" className="object-cover" /> : null}</div>)}
                    {Array.from({ length: Math.max(0, 4 - movieList.covers.length) }, (_, slot) => <div key={`empty-${slot}`} className="bg-gradient-to-br from-[#28241b] to-[#17191d]" />)}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-[#111315]/25 to-transparent" />
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3 sm:inset-x-5 sm:bottom-4">
                    <div><span className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#E8C97A]">{String(index + 1)} · {movieList.movieCount} {isPt ? "filmes" : "films"}</span><h3 className="font-display mt-1 text-xl font-semibold text-white sm:text-2xl">{movieList.title}</h3></div>
                    <span className="mb-1 shrink-0 rounded-full border border-white/20 bg-black/30 px-3 py-1.5 text-[11px] text-white/80">{isPt ? "Abrir" : "Open"} →</span>
                  </div>
                </Link>
                <div className="p-4 sm:p-5">
                  <p className="min-h-10 text-sm leading-relaxed text-white/50">{movieList.description}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-white/50"><Sparkles className="h-3.5 w-3.5 text-[#C9A96E]" /><span>{isPt ? "Assistidos" : "Watched"}</span><span className="text-white/75">{movieList.watchedCount}/{movieList.movieCount}</span></div>
                    <span className="text-sm font-semibold tabular-nums text-[#E8C97A]">{movieList.percent}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-[#c9a96e] to-[#f1d18b] transition-[width] duration-500" style={{ width: `${movieList.percent}%` }} /></div>
                  <div className="mt-4 flex justify-end"><SaveCuratedListButton listKey={movieList.slug} profileSlug={profile.slug} initialSaved={isSaved} locale={locale} onChange={(next) => setSaved((previous) => { const result = new Set(previous); if (next) result.add(movieList.slug); else result.delete(movieList.slug); return result; })} /></div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
