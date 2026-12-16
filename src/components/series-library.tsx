"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Check, ChevronDown, SlidersHorizontal, Star, Tv, X } from "lucide-react";
import { useToast } from "@/components/toast-provider";
import Link from "next/link";
import { ProfileAvatar } from "@/components/profile-avatar";
import { AddCatalogButton } from "@/components/add-catalog-button";

type Profile = "nicolas" | "ester";
type Props = { accountProfile: Profile; canChooseProfile: boolean; embedded?: boolean; locale?: "pt" | "en" };
type SeriesRecord = { id: string; tmdbId: number; name: string; overview: string | null; posterPath: string | null; firstAirDate: string | null; entries: { profile: { slug: Profile; displayName: string; themeColor: string; avatarUrl: string | null }; status: "WATCHED" | "WATCHLIST"; rating: number | string | null }[] };

export function SeriesLibrary({ accountProfile, canChooseProfile, embedded = false, locale = "pt" }: Props) {
  const toast = useToast();
  const [profile, setProfile] = useState<Profile>(accountProfile);
  const [series, setSeries] = useState<SeriesRecord[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "WATCHED" | "WATCHLIST">("all");

  const load = useCallback(async () => {
    const response = await fetch(`/api/series?profile=${profile}&status=${statusFilter}&lang=${locale === "en" ? "en-US" : "pt-BR"}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar as séries.");
    setSeries(data.series ?? []);
  }, [profile, statusFilter, locale]);

  useEffect(() => { void load().catch((error) => toast.error(error.message)); }, [load, toast]);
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
  const visibleSeries = series;
  return (
    <div className="space-y-8">
      {!embedded ? <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="section-kicker">RaulFlix</p><h1 className="font-display mt-2 text-3xl font-bold">Séries</h1><p className="mt-2 text-sm text-white/50">Sua coleção e um Top 10 separado dos filmes.</p></div>
        {canChooseProfile ? <label className="text-xs text-white/50">Perfil<select value={profile} onChange={(event) => setProfile(event.target.value as Profile)} className="input-base select-base mt-1 block min-w-36"><option value="nicolas">Nicolas</option><option value="ester">Ester</option></select></label> : null}
      </header> : null}
      {embedded ? <div className="flex flex-wrap items-center justify-between gap-3">
        <AddCatalogButton href="/add?type=tv" label="Adicionar série" />
        <div className="relative ml-auto flex items-center gap-2">
          <div className={`panel min-w-0 p-0 ${filtersOpen ? "w-full sm:w-[min(100%,720px)]" : "h-11 w-fit max-w-full"}`}>
            <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} className="inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-white/75 transition hover:bg-white/[0.05] hover:text-white"><SlidersHorizontal size={15} className="text-[#d7a85b]"/><span>{filtersOpen ? "Ocultar filtros" : "Filtros"}</span><ChevronDown size={14} className={`transition-transform ${filtersOpen ? "rotate-180" : ""}`}/></button>
            {filtersOpen ? <div className="grid gap-3 p-3 sm:grid-cols-2"><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="input-base select-base"><option value="all">Todos os status</option><option value="WATCHED">Assistidas</option><option value="WATCHLIST">Quero assistir</option></select>{canChooseProfile ? <label className="text-xs text-white/50">Perfil<select value={profile} onChange={(event) => setProfile(event.target.value as Profile)} className="input-base select-base mt-1 block w-full"><option value="nicolas">Nicolas</option><option value="ester">Ester</option></select></label> : null}</div> : null}
          </div>
        </div>
        {filtersOpen && (statusFilter !== "all" || canChooseProfile && profile !== accountProfile) ? <button type="button" onClick={() => { setStatusFilter("all"); setProfile(accountProfile); }} className="inline-flex h-9 w-full items-center gap-1.5 px-3 text-xs text-white/45 hover:text-white sm:w-auto"><X size={13}/>Limpar filtros</button> : null}
      </div> : null}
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
                    {item.posterPath ? <Image src={`/api/tmdb/image?path=${encodeURIComponent(item.posterPath)}&size=w342`} alt={item.name} fill unoptimized sizes="(max-width: 639px) 44vw, (max-width: 1023px) 29vw, 18vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/> : <div className="grid h-full place-items-center"><Tv/></div>}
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
    </div>
  );
}

