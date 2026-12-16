"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, LoaderCircle, Plus, Search, Star, Tv, Trophy } from "lucide-react";
import { ProfileAvatar } from "@/components/profile-avatar";
import { useToast } from "@/components/toast-provider";

type Profile = "nicolas" | "ester";
type SeriesRecord = { id: string; tmdbId: number; name: string; overview: string | null; posterPath: string | null; firstAirDate: string | null; entries: { profile: { slug: Profile; displayName: string; themeColor: string; avatarUrl: string | null }; status: "WATCHED" | "WATCHLIST"; rating: number | string | null }[]; top10: { rank: number }[] };
type SearchResult = { id: number; name: string; first_air_date?: string; poster_path: string | null; overview?: string };

export function SeriesLibrary({ accountProfile, canChooseProfile }: { accountProfile: Profile; canChooseProfile: boolean }) {
  const toast = useToast();
  const [profile, setProfile] = useState<Profile>(accountProfile);
  const [series, setSeries] = useState<SeriesRecord[]>([]);
  const [top10, setTop10] = useState<{ series: SeriesRecord; rank: number }[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<number | string | null>(null);

  const load = useCallback(async () => {
    const response = await fetch(`/api/series?profile=${profile}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar as séries.");
    setSeries(data.series ?? []);
    setTop10(data.top10 ?? []);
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

  async function add(tmdbId: number) {
    setBusyId(tmdbId);
    try {
      const response = await fetch("/api/series", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tmdbId, profile }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível adicionar a série.");
      setQuery(""); setResults([]); await load(); toast.success("Série adicionada à sua lista.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Falha ao adicionar série."); }
    finally { setBusyId(null); }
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

  async function toggleTop10(item: SeriesRecord) {
    setBusyId(item.id);
    try {
      const exists = item.top10.length > 0;
      const response = await fetch(`/api/series/${item.id}/top10?profile=${profile}`, { method: exists ? "DELETE" : "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error === "TOP10_LIMIT" ? "O Top 10 de séries já está completo." : data.error || "Falha ao atualizar Top 10.");
      await load();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Falha ao atualizar Top 10."); }
    finally { setBusyId(null); }
  }

  const profileEntry = (item: SeriesRecord) => item.entries.find((entry) => entry.profile.slug === profile);
  const watchedBy = (item: SeriesRecord) => item.entries.filter((entry) => entry.status === "WATCHED");
  const seriesRating = (item: SeriesRecord) => {
    const ratings = watchedBy(item).map((entry) => entry.rating == null ? null : Number(entry.rating)).filter((rating): rating is number => rating !== null && Number.isFinite(rating));
    if (ratings.length === 0) return null;
    return ratings.length === 1 ? ratings[0] : ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
  };
  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="section-kicker">RaulFlix</p><h1 className="font-display mt-2 text-3xl font-bold">Séries</h1><p className="mt-2 text-sm text-white/50">Sua coleção e um Top 10 separado dos filmes.</p></div>
        {canChooseProfile ? <label className="text-xs text-white/50">Perfil<select value={profile} onChange={(event) => setProfile(event.target.value as Profile)} className="input-base select-base mt-1 block min-w-36"><option value="nicolas">Nicolas</option><option value="ester">Ester</option></select></label> : null}
      </header>
      <section className="panel p-4 sm:p-5">
        <label className="flex items-center gap-3"><Search className="h-5 w-5 shrink-0 text-[#C9A96E]"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar uma série para adicionar..." className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/35"/></label>
        {query.trim().length >= 2 ? <div className="mt-3 divide-y divide-white/[0.07] border-t border-white/[0.08]">{searching ? <p className="py-4 text-sm text-white/50">Buscando...</p> : results.map((item) => <div key={item.id} className="flex items-center gap-3 py-3"><div className="h-16 w-11 shrink-0 overflow-hidden rounded-md bg-white/5">{item.poster_path ? <img src={`/api/tmdb/image?path=${encodeURIComponent(item.poster_path)}&size=w185`} alt="" className="h-full w-full object-cover"/> : null}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.name}</p><p className="text-xs text-white/45">{item.first_air_date?.slice(0,4) || "Ano desconhecido"}</p></div><button type="button" onClick={() => void add(item.id)} disabled={busyId === item.id} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#E8B84E] px-3 text-xs font-semibold text-[#171512] disabled:opacity-50">{busyId === item.id ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <Plus className="h-4 w-4"/>} Adicionar</button></div>)}</div> : null}
      </section>
      <section className="space-y-4"><h2 className="flex items-center gap-2 text-xl font-semibold"><Trophy className="h-5 w-5 text-[#E8B84E]"/>Top 10 de séries <span className="text-sm font-normal text-white/40">{top10.length}/10</span></h2>{top10.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{top10.map(({ series: item, rank }) => <article key={item.id} className="relative overflow-hidden rounded-xl border border-[#E8B84E]/20 bg-white/[0.03]"><span className="absolute left-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-lg bg-black/75 text-sm font-bold text-[#E8B84E]">{rank}</span><div className="aspect-[2/3] bg-white/5">{item.posterPath ? <img src={`/api/tmdb/image?path=${encodeURIComponent(item.posterPath)}&size=w342`} alt="" className="h-full w-full object-cover"/> : <div className="grid h-full place-items-center"><Tv/></div>}</div><p className="truncate p-2 text-sm font-medium">{item.name}</p></article>)}</div> : <p className="text-sm text-white/45">Adicione suas favoritas ao Top 10 pela coleção abaixo.</p>}</section>
      <section className="space-y-4"><h2 className="text-xl font-semibold">Minha coleção <span className="text-sm font-normal text-white/40">{series.length}</span></h2>{series.length ? <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{series.map((item) => { const entry = profileEntry(item); const viewers = watchedBy(item); const watched = entry?.status === "WATCHED"; const rating = seriesRating(item); const inTop10 = item.top10.length > 0; return <article key={item.id} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.025]"><div className="relative aspect-[2/3] overflow-hidden bg-white/5">{item.posterPath ? <img src={`/api/tmdb/image?path=${encodeURIComponent(item.posterPath)}&size=w342`} alt={item.name} className="h-full w-full object-cover"/> : <div className="grid h-full place-items-center"><Tv/></div>}<div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 pt-12"><div className="flex -space-x-1.5">{viewers.map((viewer) => <ProfileAvatar key={viewer.profile.slug} slug={viewer.profile.slug} name={viewer.profile.displayName} color={viewer.profile.themeColor} imageUrl={viewer.profile.avatarUrl} className="h-[22px] w-[22px] ring-2 ring-black/60"/>)}</div>{rating !== null ? <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-[10px] font-semibold text-amber-100 ring-1 ring-white/15 backdrop-blur-sm"><Star className="h-3 w-3 fill-amber-300 text-amber-300"/>{rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</span> : null}</div></div><div className="space-y-2 p-3"><h3 className="truncate text-sm font-semibold">{item.name}</h3><p className="text-xs text-white/45">{item.firstAirDate?.slice(0,4) || "—"} · {watched ? "Assistida" : "Quero assistir"}</p><div className="flex gap-2"><button type="button" disabled={busyId === item.id} onClick={() => void update(item.id, { status: watched ? "WATCHLIST" : "WATCHED", watchedDate: watched ? null : new Date().toISOString().slice(0,10) })} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 px-2 text-[11px] text-white/75 disabled:opacity-50">{watched ? <Check size={14}/> : <Tv size={14}/>} {watched ? "Assistida" : "Marcar vista"}</button><button type="button" disabled={busyId === item.id} onClick={() => void toggleTop10(item)} aria-label={inTop10 ? "Remover do Top 10" : "Adicionar ao Top 10"} className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${inTop10 ? "border-[#E8B84E]/40 text-[#E8B84E]" : "border-white/10 text-white/50"}`}><Trophy size={15}/></button></div>{entry?.rating != null ? <p className="text-xs text-[#E8B84E]">Sua nota: {Number(entry.rating).toLocaleString("pt-BR")}/10</p> : null}</div></article>; })}</div> : <div className="panel py-12 text-center text-sm text-white/45">Ainda não há séries nesta coleção.</div>}</section>
    </div>
  );
}
