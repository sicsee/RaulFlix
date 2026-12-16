"use client";

import { useState, type ReactNode } from "react";
import { Film, Tv } from "lucide-react";

type CatalogTypeSwitchProps = {
  movies: ReactNode;
  series: ReactNode;
  moviesTitle: string;
  moviesKicker: string;
  moviesCount: string;
  seriesTitle: string;
  seriesKicker: string;
  seriesCount: string;
};

export function CatalogTypeSwitch({ movies, series, moviesTitle, moviesKicker, moviesCount, seriesTitle, seriesKicker, seriesCount }: CatalogTypeSwitchProps) {
  const [type, setType] = useState<"movies" | "series">("movies");
  return <div className="space-y-6">
    <header className="page-header">
      <p className="section-kicker">{type === "movies" ? moviesKicker : seriesKicker}</p>
      <h1 className="font-display mt-3 text-[clamp(2rem,4.5vw,3.4rem)] font-bold tracking-[-0.03em] text-[#f5f1ea]">
        {type === "movies" ? moviesTitle : seriesTitle}
      </h1>
      <p className="mt-2 text-sm text-white/45">{type === "movies" ? moviesCount : seriesCount}</p>
    </header>
    <div className="inline-flex rounded-xl border border-white/10 bg-[#111318] p-1" role="tablist" aria-label="Tipo de catálogo">
      <button type="button" role="tab" aria-selected={type === "movies"} onClick={() => setType("movies")} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition ${type === "movies" ? "bg-[#E8B84E] text-[#171512]" : "text-white/55 hover:text-white"}`}><Film size={16}/>Filmes</button>
      <button type="button" role="tab" aria-selected={type === "series"} onClick={() => setType("series")} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition ${type === "series" ? "bg-[#E8B84E] text-[#171512]" : "text-white/55 hover:text-white"}`}><Tv size={16}/>Séries</button>
    </div>
    <div role="tabpanel">{type === "movies" ? movies : series}</div>
  </div>;
}
