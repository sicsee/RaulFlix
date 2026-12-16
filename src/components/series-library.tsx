"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ChevronDown, Plus, Search, SlidersHorizontal, Star, Tv, X } from "lucide-react";
import { useToast } from "@/components/toast-provider";
import Link from "next/link";
import { ProfileAvatar } from "@/components/profile-avatar";
import { AddSeriesReview } from "@/components/add-series-review";

type Profile = "nicolas" | "ester";
type SeriesRecord = { id: string; tmdbId: number; name: string; overview: string | null; posterPath: string | null; firstAirDate: string | null; entries: { profile: { slug: Profile; displayName: string; themeColor: string; avatarUrl: string | null }; status: "WATCHED" | "WATCHLIST"; rating: number | string | null }[] };
type SearchResult = { id: number; name: string; first_air_date?: string; poster_path: string | null; overview?: string };

export function SeriesLibrary({ accountProfile, canChooseProfile, embedded = false }: { accountProfile: Profile; canChooseProfile: boolean; embedded?: boolean }) {
  const toast = useToast();
  const [profile, setProfile] = useState<Profile>(accountProfile);
  const [series, setSeries] = useState<SeriesRecord[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedSeries, setSelectedSeries] = useState<SearchResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<number | string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "WATCHED" | "WATCHLIST">("all");

  const load = useCallback(async () => {
    const response = await fetch(`/api/series?profile=${profile}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar as séries.");
    setSeries(data.series ?? []);
  }, [profile]);

  useEffect(() => { void load().catch((error) => toast.error(error.message)); }, [load, toast]);
  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); setSearching(false); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/tmdb/tv-search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Falha na busca.");
        setResults(data.results ?? []);
      } catch (error) { if (!controller.signal.aborted) toast.error(error instanceof Error ? error.message : "Falha na busca."); }
      finally { if (!controller.signal.aborted) setSearching(false); }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, toast]);

  function finishAdd() {
    setSelectedSeries(null);
    setQuery("");
    setResults([]);
    void load();
  }

  async function update(id: string, body: Record<string, unknown>) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/series/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile, ...body }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível atualizar a série.");
      await load();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Falha ao atualizar."); }
    finally { setBusyId(null); }
  }

  const profileEntry = (item: SeriesRecord) => item.entries.find((entry) => entry.profile.slug === profile);
  const watchedBy = (item: SeriesRecord) => item.entries.filter((entry) => entry.status === "WATCHED");
  const seriesRating = (item: SeriesRecord) => {
    const ratings = watchedBy(item)
      .map((entry) => entry.rating == null ? null : Number(entry.rating))
      .filter((rating): rating is number => rating !== null && Number.isFinite(rating));
    if (ratings.length === 0) return null;
    return ratings.length === 1 ? ratings[0] : ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
  };
  const visibleSeries = series.filter((item) => statusFilter === "all" || profileEntry(item)?.status === statusFilter);
  return (
    <div className="space-y-8">
      {!embedded ? <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="section-kicker">RaulFlix</p><h1 className="font-display mt-2 text-3xl font-bold">Séries</h1><p className="mt-2 text-sm text-white/50">Sua coleção e um Top 10 separado dos filmes.</p></div>
        {canChooseProfile ? <label className="text-xs text-white/50">Perfil<select value={profile} onChange={(event) => setProfile(event.target.value as Profile)} className="input-base select-base mt-1 block min-w-36"><option value="nicolas">Nicolas</option><option value="ester">Ester</option></select></label> : null}
      </header> : null}
      {embedded ? <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => { setAddOpen((open) => !open); setFiltersOpen(false); }} aria-expanded={addOpen} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#e6b15c] px-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(230,177,92,0.18)] transition hover:bg-[#f0c06f]"><Plus size={16}/>{addOpen ? "Fechar" : "Adicionar série"}</button>
        <div className="relative ml-auto flex items-center gap-2">
          <div className={`panel min-w-0 p-0 ${filtersOpen ? "w-full sm:w-[min(100%,720px)]" : "h-11 w-fit max-w-full"}`}>
            <button type="button" onClick={() => { setFiltersOpen((open) => !open); setAddOpen(false); }} aria-expanded={filtersOpen} className="inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-white/75 transition hover:bg-white/[0.05] hover:text-white"><SlidersHorizontal size={15} className="text-[#d7a85b]"/><span>{filtersOpen ? "Ocultar filtros" : "Filtros"}</span><ChevronDown size={14} className={`transition-transform ${filtersOpen ? "rotate-180" : ""}`}/></button>
            {filtersOpen ? <div className="grid gap-3 p-3 sm:grid-cols-2"><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="input-base select-base"><option value="all">Todos os status</option><option value="WATCHED">Assistidas</option><option value="WATCHLIST">Quero assistir</option></select>{canChooseProfile ? <label className="text-xs text-white/50">Perfil<select value={profile} onChange={(event) => setProfile(event.target.value as Profile)} className="input-base select-base mt-1 block w-full"><option value="nicolas">Nicolas</option><option value="ester">Ester</option></select></label> : null}</div> : null}
          </div>
        </div>
        {filtersOpen && (statusFilter !== "all" || canChooseProfile && profile !== accountProfile) ? <button type="button" onClick={() => { setStatusFilter("all"); setProfile(accountProfile); }} className="inline-flex h-9 w-full items-center gap-1.5 px-3 text-xs text-white/45 hover:text-white sm:w-auto"><X size={13}/>Limpar filtros</button> : null}
      </div> : <section className="panel p-4 sm:p-5"><label className="flex items-center gap-3"><Search className="h-5 w-5 shrink-0 text-[#C9A96E]"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar uma série para adicionar..." className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/35"/></label></section>}
      {embedded && addOpen ? <section className="panel p-4 sm:p-5"><label className="flex items-center gap-3"><Search className="h-5 w-5 shrink-0 text-[#C9A96E]"/><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar uma série para adicionar..." className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/35"/></label>{query.trim().length >= 2 ? <div className="mt-3 divide-y divide-white/[0.07] border-t border-white/[0.08]">{searching ? <p className="py-4 text-sm text-white/50">Buscando...</p> : results.length ? results.map((item) => <div key={item.id} className="flex items-center gap-3 py-3"><div className="h-16 w-11 shrink-0 overflow-hidden rounded-md bg-white/5">{item.poster_path ? <img src={`/api/tmdb/image?path=${encodeURIComponent(item.poster_path)}&size=w185`} alt="" className="h-full w-full object-cover"/> : null}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.name}</p><p className="text-xs text-white/45">{item.first_air_date?.slice(0,4) || "Ano desconhecido"}</p></div><button type="button" onClick={() => setSelectedSeries(item)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#E8B84E] px-3 text-xs font-semibold text-[#171512]"><Plus className="h-4 w-4"/> Registrar</button></div>) : <p className="py-4 text-sm text-white/45">Nenhuma série encontrada.</p>}</div> : null}</section> : null}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Minha coleção <span className="text-sm font-normal text-white/40">{visibleSeries.length}</span></h2>
        {visibleSeries.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {visibleSeries.map((item) => {
              const entry = profileEntry(item);
              const viewers = watchedBy(item);
              const watched = entry?.status === "WATCHED";
              const rating = seriesRating(item);
              return (
                <article key={item.id} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.025]">
                  <Link href={`/series/${item.id}`} aria-label={`Abrir ${item.name}`} className="group relative block aspect-[2/3] overflow-hidden bg-white/5">
                    {item.posterPath ? <img src={`/api/tmdb/image?path=${encodeURIComponent(item.posterPath)}&size=w342`} alt={item.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"/> : <div className="grid h-full place-items-center"><Tv/></div>}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 pt-12">
                      <div className="flex -space-x-1.5">
                        {viewers.map((viewer) => (
                          <ProfileAvatar
                            key={viewer.profile.slug}
                            slug={viewer.profile.slug}
                            name={viewer.profile.displayName}
                            color={viewer.profile.themeColor}
                            imageUrl={viewer.profile.avatarUrl}
                            className="h-[22px] w-[22px] ring-2 ring-black/60"
                          />
                        ))}
                      </div>
                      {rating !== null ? <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-[10px] font-semibold text-amber-100 ring-1 ring-white/15 backdrop-blur-sm"><Star className="h-3 w-3 fill-amber-300 text-amber-300"/>{rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</span> : null}
                    </div>
                  </Link>
                  <div className="space-y-2 p-3">
                    <Link href={`/series/${item.id}`} className="block truncate text-sm font-semibold hover:text-[#E8C97A]">{item.name}</Link>
                    <p className="text-xs text-white/45">{item.firstAirDate?.slice(0,4) || "—"} · {watched ? "Assistida" : "Quero assistir"}</p>
                    <div className="flex gap-2">
                      <button type="button" disabled={busyId === item.id} onClick={() => void update(item.id, { status: watched ? "WATCHLIST" : "WATCHED", watchedDate: watched ? null : new Date().toISOString().slice(0,10) })} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 px-2 text-[11px] text-white/75 disabled:opacity-50">{watched ? <Check size={14}/> : <Tv size={14}/>} {watched ? "Assistida" : "Marcar vista"}</button>
                    </div>
                    {entry?.rating != null ? <p className="text-xs text-[#E8B84E]">Sua nota: {Number(entry.rating).toLocaleString("pt-BR")}/10</p> : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : <div className="panel py-12 text-center text-sm text-white/45">{series.length ? "Nenhuma série corresponde aos filtros." : "Ainda não há séries nesta coleção."}</div>}
      </section>
      {selectedSeries ? <AddSeriesReview series={selectedSeries} accountProfile={accountProfile} isAdmin={canChooseProfile} onClose={() => setSelectedSeries(null)} onSaved={finishAdd}/> : null}
    </div>
  );
}

