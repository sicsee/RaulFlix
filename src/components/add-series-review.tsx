"use client";

import { useState } from "react";
import { Bookmark, Check, Eye, Heart, LoaderCircle, Save, Users, X } from "lucide-react";
import { RatingStars } from "@/components/rating-stars";
import { useToast } from "@/components/toast-provider";

type Profile = "nicolas" | "ester";
type Status = "WATCHED" | "WATCHLIST";
type Draft = { status: Status; rating: number | null; watchedDate: string; review: string; isFavorite: boolean };
type Series = { id: number; name: string; first_air_date?: string; poster_path: string | null; overview?: string };

function today() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function newDraft(): Draft {
  return { status: "WATCHED", rating: null, watchedDate: today(), review: "", isFavorite: false };
}

export function AddSeriesReview({ series, accountProfile, isAdmin, onClose, onSaved }: {
  series: Series;
  accountProfile: Profile;
  isAdmin: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [profile, setProfile] = useState<Profile>(accountProfile);
  const [together, setTogether] = useState(false);
  const [drafts, setDrafts] = useState<Record<Profile, Draft>>({ nicolas: newDraft(), ester: newDraft() });
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const active = drafts[profile];

  function update(patch: Partial<Draft>) {
    setDrafts((current) => together
      ? { nicolas: { ...current.nicolas, ...patch }, ester: { ...current.ester, ...patch } }
      : { ...current, [profile]: { ...current[profile], ...patch } });
  }

  async function save() {
    const targets: Profile[] = together ? ["nicolas", "ester"] : [profile];
    const body: Record<string, unknown> = { tmdbId: series.id };
    for (const target of targets) {
      const draft = drafts[target];
      body[target] = {
        status: draft.status,
        rating: draft.rating,
        watchedDate: draft.status === "WATCHED" ? draft.watchedDate || null : null,
        reviewShort: draft.review.trim() || null,
        isFavorite: draft.status === "WATCHED" && draft.isFavorite,
      };
    }

    setSaving(true);
    try {
      const response = await fetch("/api/series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível salvar a série.");
      toast.success(together ? "Série registrada para os dois." : "Série adicionada à coleção.");
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar a série.");
    } finally {
      setSaving(false);
    }
  }

  const profiles: Array<{ slug: Profile; name: string; color: string }> = [
    { slug: "nicolas", name: "Nicolas", color: "#7FAE93" },
    { slug: "ester", name: "Ester", color: "#D4A0A0" },
  ];

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="add-series-title" className="max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#151413] p-4 shadow-2xl sm:rounded-3xl sm:p-6">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-[68px] w-[46px] shrink-0 overflow-hidden rounded-lg bg-white/5">
              {series.poster_path ? <img src={`/api/tmdb/image?path=${encodeURIComponent(series.poster_path)}&size=w185`} alt="" className="h-full w-full object-cover" /> : null}
            </div>
            <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Adicionar série</p><h2 id="add-series-title" className="mt-1 line-clamp-2 text-lg font-semibold">{series.name}</h2><p className="mt-1 text-xs text-white/45">{series.first_air_date?.slice(0, 4) || "Ano desconhecido"}</p></div>
          </div>
          <button type="button" aria-label="Fechar" disabled={saving} onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"><X size={18} /></button>
        </header>

        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">Sua avaliação</p>
          <h3 className="mt-2 text-lg font-semibold">Quem está avaliando?</h3>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {profiles.map((item) => {
              const selected = profile === item.slug;
              return <button key={item.slug} type="button" disabled={!isAdmin && item.slug !== accountProfile} onClick={() => setProfile(item.slug)} className={`relative flex min-h-[58px] items-center gap-3 rounded-xl border p-2.5 text-left transition ${selected ? "border-white/20 bg-white/[0.08]" : "border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.05]"}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-black/80" style={{ backgroundColor: item.color }}>{item.name[0]}</span><span className="min-w-0"><span className="block text-sm font-medium">{item.name}</span><span className="block text-xs text-white/45">{drafts[item.slug].rating == null ? "Sem avaliação" : `${drafts[item.slug].rating}/10`}</span></span>{selected ? <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-[#C9A84C]/20 text-[#E7C86A]"><Check size={12}/></span> : null}
              </button>;
            })}
          </div>

          {isAdmin ? <button type="button" aria-pressed={together} onClick={() => {
            const next = !together;
            setTogether(next);
            if (next) {
              const source = { ...drafts[profile], status: "WATCHED" as const };
              setDrafts({ nicolas: { ...source }, ester: { ...source } });
            }
          }} className={`mt-3 flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${together ? "border-[#C9A84C]/30 bg-[#C9A84C]/[0.08]" : "border-white/[0.07] bg-white/[0.02]"}`}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${together ? "border-[#C9A84C]/30 bg-[#C9A84C]/15 text-[#E7C86A]" : "border-white/10 text-white/50"}`}><Users size={16}/></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium">Vimos juntos</span><span className="block text-xs leading-4 text-white/45">A mesma avaliação será salva para Nicolas e Ester.</span></span><span className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${together ? "bg-[#C9A84C]/50" : "bg-white/15"}`}><span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${together ? "translate-x-6" : "translate-x-1"}`}/></span>
          </button> : null}

          <fieldset disabled={!isAdmin && profile !== accountProfile || saving} className="mt-5 space-y-5 disabled:opacity-75">
            <div><p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-white/45">{together ? "Avaliação compartilhada" : `Avaliando como ${profile === "nicolas" ? "Nicolas" : "Ester"}`}</p><div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => update({ status: "WATCHED" })} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm ${active.status === "WATCHED" ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-100" : "border-white/10 bg-white/[0.03] text-white/70"}`}><Eye size={16}/>Assistida</button>
              <button type="button" onClick={() => update({ status: "WATCHLIST", watchedDate: "", isFavorite: false })} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm ${active.status === "WATCHLIST" ? "border-amber-300/25 bg-amber-400/10 text-amber-100" : "border-white/10 bg-white/[0.03] text-white/70"}`}><Bookmark size={16}/>Quero ver</button>
            </div></div>
            <button type="button" disabled={active.status !== "WATCHED"} aria-pressed={active.isFavorite} onClick={() => update({ isFavorite: !active.isFavorite })} className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-sm disabled:opacity-40 ${active.isFavorite ? "border-rose-300/25 bg-rose-400/10 text-rose-100" : "border-white/10 bg-white/[0.03] text-white/70"}`}><Heart className={active.isFavorite ? "fill-current" : ""} size={16}/>Favorito</button>
            {active.status === "WATCHED" ? <label className="block"><span className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-white/45">Sua nota</span><div className="rounded-2xl border border-white/[0.06] bg-black/10 p-3"><RatingStars value={active.rating} onChange={(rating) => update({ rating })} max={10} size="lg"/></div></label> : null}
            {active.status === "WATCHED" ? <label className="block"><span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-white/45">Data (opcional)</span><input type="date" value={active.watchedDate} onChange={(event) => update({ watchedDate: event.target.value })} className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-[#C9A84C]/40"/></label> : null}
            <label className="block"><span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-white/45">Comentário (opcional)</span><textarea maxLength={280} value={active.review} onChange={(event) => update({ review: event.target.value })} placeholder="O que você achou da série?" rows={3} className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm leading-relaxed outline-none placeholder:text-white/30 focus:border-[#C9A84C]/40"/><span className="mt-1 block text-right text-[10px] text-white/35">{active.review.length}/280</span></label>
          </fieldset>
        </div>

        <div className="mt-4 flex gap-2"><button type="button" disabled={saving} onClick={onClose} className="min-h-11 flex-1 rounded-xl border border-white/10 px-4 text-sm text-white/70 hover:bg-white/[0.04]">Cancelar</button><button type="button" disabled={saving} onClick={() => void save()} className="inline-flex min-h-11 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-[#E8B84E] px-4 text-sm font-semibold text-[#171512] disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin"/> : <Save size={16}/>} {saving ? "Salvando..." : together ? "Salvar para os dois" : "Salvar avaliação"}</button></div>
      </section>
    </div>
  );
}
