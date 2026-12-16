"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check, Eye, Heart, LoaderCircle, Save, Trash2, Trophy, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { RatingStars } from "@/components/rating-stars";
import { useToast } from "@/components/toast-provider";

type Profile = "nicolas" | "ester";
type Status = "WATCHED" | "WATCHLIST";
type Entry = { profile: Profile; status: Status; rating: number | null; watchedDate: string | null; reviewShort: string | null; isFavorite: boolean };
type EntryInput = Omit<Entry, "profile"> & { profile: string };
type Draft = { status: Status; rating: number | null; watchedDate: string; review: string; isFavorite: boolean };

function draftFrom(entry?: Pick<Entry, "status" | "rating" | "watchedDate" | "reviewShort" | "isFavorite">): Draft {
  return {
    status: entry?.status ?? "WATCHLIST",
    rating: entry?.rating ?? null,
    watchedDate: entry?.watchedDate ?? "",
    review: entry?.reviewShort ?? "",
    isFavorite: entry?.isFavorite ?? false,
  };
}

export function SeriesDetailActions({ seriesId, entries, accountProfile, isAdmin, top10 }: { seriesId: string; entries: EntryInput[]; accountProfile: Profile; isAdmin: boolean; top10: string[] }) {
  const router = useRouter();
  const toast = useToast();
  const [profile, setProfile] = useState<Profile>(accountProfile);
  const [entryByProfile, setEntryByProfile] = useState<Partial<Record<Profile, Entry>>>(() => Object.fromEntries(entries.filter((entry) => entry.profile === "nicolas" || entry.profile === "ester").map((entry) => [entry.profile, { ...entry, profile: entry.profile as Profile }])));
  const [drafts, setDrafts] = useState<Record<Profile, Draft>>(() => ({
    nicolas: draftFrom(entries.find((entry) => entry.profile === "nicolas")),
    ester: draftFrom(entries.find((entry) => entry.profile === "ester")),
  }));
  const [together, setTogether] = useState(false);
  const [saving, setSaving] = useState(false);
  const [top10Set, setTop10Set] = useState<Set<Profile>>(() => new Set(top10.filter((slug): slug is Profile => slug === "nicolas" || slug === "ester")));
  const [top10Busy, setTop10Busy] = useState(false);
  const active = drafts[profile];
  const activeEntry = entryByProfile[profile];
  const canEdit = isAdmin || profile === accountProfile;
  const profileData: Array<{ slug: Profile; name: string; color: string }> = [
    { slug: "nicolas", name: "Nicolas", color: "#7FAE93" },
    { slug: "ester", name: "Ester", color: "#D4A0A0" },
  ];

  function update(patch: Partial<Draft>) {
    setDrafts((current) => together && isAdmin
      ? { nicolas: { ...current.nicolas, ...patch }, ester: { ...current.ester, ...patch } }
      : { ...current, [profile]: { ...current[profile], ...patch } });
  }

  function chooseProfile(next: Profile) {
    setProfile(next);
    setTogether(false);
  }

  function toggleTogether() {
    const next = !together;
    setTogether(next);
    if (next) {
      const shared = { ...active, status: "WATCHED" as const };
      setDrafts({ nicolas: { ...shared }, ester: { ...shared } });
    }
  }

  async function save() {
    if (!canEdit || saving) return;
    const targets: Profile[] = together && isAdmin ? ["nicolas", "ester"] : [profile];
    setSaving(true);
    try {
      const savedEntries = await Promise.all(targets.map(async (target) => {
        const draft = drafts[target];
        const response = await fetch(`/api/series/${seriesId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profile: target,
            status: draft.status,
            rating: draft.rating,
            watchedDate: draft.watchedDate || null,
            reviewShort: draft.review.trim() || null,
            isFavorite: draft.isFavorite,
          }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Falha ao salvar a avaliação.");
        return { profile: target, entry: { ...result.entry, profile: target } as Entry };
      }));
      setEntryByProfile((current) => ({ ...current, ...Object.fromEntries(savedEntries.map(({ profile: slug, entry }) => [slug, entry])) }));
      toast.success(together ? "Avaliação salva para os dois." : "Avaliação salva.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar a avaliação.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!canEdit || !activeEntry || saving) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/series/${seriesId}?profile=${profile}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível remover o registro.");
      setEntryByProfile((current) => { const next = { ...current }; delete next[profile]; return next; });
      setDrafts((current) => ({ ...current, [profile]: draftFrom() }));
      setTogether(false);
      toast.success("Registro removido.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível remover o registro.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleTop10() {
    if (!canEdit || top10Busy) return;
    setTop10Busy(true);
    const inTop10 = top10Set.has(profile);
    try {
      const response = await fetch(`/api/series/${seriesId}/top10?profile=${profile}`, { method: inTop10 ? "DELETE" : "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error === "TOP10_LIMIT" ? "Este perfil já tem 10 séries no Top 10." : "Não foi possível atualizar o Top 10.");
      setTop10Set((current) => { const next = new Set(current); inTop10 ? next.delete(profile) : next.add(profile); return next; });
      toast.success(inTop10 ? "Série removida do Top 10." : "Série adicionada ao Top 10.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o Top 10.");
    } finally {
      setTop10Busy(false);
    }
  }

  return (
    <section className="h-fit space-y-5 rounded-[1.5rem] border border-white/[0.06] bg-[#161413]/80 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">Sua avaliação</p><h2 className="mt-2 text-lg font-semibold tracking-tight text-[#F5F1EB]">Quem está avaliando?</h2></div>
        <button type="button" onClick={() => void toggleTop10()} disabled={!canEdit || top10Busy} className={cn("inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50", top10Set.has(profile) ? "border-[#d8a86d]/30 bg-[#d8a86d]/12 text-[#f2d8b6]" : "border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.06]")}><Trophy size={15}/><span>{top10Busy ? "Salvando..." : top10Set.has(profile) ? "No Top 10" : "Top 10"}</span></button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {profileData.map((item) => {
          const selected = profile === item.slug;
          const entry = entryByProfile[item.slug];
          return <button key={item.slug} type="button" onClick={() => chooseProfile(item.slug)} className={cn("relative flex min-h-[62px] min-w-0 items-center gap-3 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A84C]/50", selected ? "border-white/20 bg-white/[0.08]" : "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05]")}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-[#0F0D0C]" style={{ backgroundColor: item.color }}>{item.name[0]}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-[#F5F1EB]">{item.name}</span><span className="block truncate text-xs text-white/45">{entry ? entry.rating == null ? "Sem avaliação..." : `${entry.rating}/10` : "Sem avaliação..."}</span></span>{selected ? <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-[#C9A84C]/20 text-[#E7C86A]"><Check size={12}/></span> : null}
          </button>;
        })}
      </div>

      {isAdmin ? <button type="button" aria-pressed={together} onClick={toggleTogether} className={cn("flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors", together ? "border-[#C9A84C]/30 bg-[#C9A84C]/[0.08]" : "border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04]")}>
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg border", together ? "border-[#C9A84C]/30 bg-[#C9A84C]/15 text-[#E7C86A]" : "border-white/10 bg-white/[0.03] text-white/50")}><Users size={16}/></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-[#F5F1EB]">Vimos juntos</span><span className="block text-xs leading-4 text-white/45">A mesma avaliação será salva para Nicolas e Ester.</span></span><span className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors", together ? "border-[#C9A84C]/40 bg-[#C9A84C]/40" : "border-white/10 bg-white/10")}><span className={cn("h-4 w-4 rounded-full bg-white shadow transition-transform", together ? "translate-x-6" : "translate-x-1")}/></span>
      </button> : null}

      <fieldset disabled={!canEdit || saving} className="min-w-0 space-y-5 border-0 p-0 disabled:opacity-75">
        <div><p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-white/45">{together ? "Avaliação compartilhada" : `Avaliando como ${profileData.find((item) => item.slug === profile)?.name}`}</p><div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => update({ status: "WATCHED" })} className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors", active.status === "WATCHED" ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-100" : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06]")}><Eye size={16}/>Assistida</button>
          <button type="button" onClick={() => update({ status: "WATCHLIST" })} className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors", active.status === "WATCHLIST" ? "border-amber-300/25 bg-amber-400/10 text-amber-100" : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06]")}><Bookmark size={16}/>Quero ver</button>
        </div></div>

        <button type="button" onClick={() => update({ isFavorite: !active.isFavorite })} className={cn("inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors", active.isFavorite ? "border-rose-300/25 bg-rose-400/10 text-rose-100" : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06]")}><Heart className={cn("h-4 w-4", active.isFavorite && "fill-current")}/>Favorito</button>

        <div><p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-white/45">Sua nota</p><div className="rounded-2xl border border-white/[0.06] bg-black/10 p-3 sm:p-4"><RatingStars value={active.rating} onChange={(rating) => update({ rating })} max={10} size="lg"/></div></div>

        <label className="block"><span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-white/45">Data (opcional)</span><input type="date" value={active.watchedDate} onChange={(event) => update({ watchedDate: event.target.value })} className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none transition-colors focus:border-[#C9A84C]/40 focus:ring-2 focus:ring-[#C9A84C]/15"/></label>

        <label className="block"><span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-white/45">Comentário (opcional)</span><textarea maxLength={280} value={active.review} onChange={(event) => update({ review: event.target.value })} placeholder="O que você achou da série?" rows={4} className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm leading-relaxed text-white outline-none placeholder:text-white/30 focus:border-[#C9A84C]/40 focus:ring-2 focus:ring-[#C9A84C]/15"/><span className="mt-1 block text-right text-[10px] text-white/35">{active.review.length}/280</span></label>

        <div className="grid grid-cols-2 items-center gap-2"><button type="button" onClick={() => void save()} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#d8a86d]/30 bg-[#d8a86d]/14 px-2 py-2.5 text-xs font-medium text-[#f2d8b6] transition-colors hover:bg-[#d8a86d]/20 sm:gap-2 sm:px-3 sm:text-sm">{saving ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>}{saving ? "Salvando..." : together ? "Salvar para os dois" : "Salvar avaliação"}</button><button type="button" onClick={() => void remove()} disabled={!activeEntry} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2.5 text-xs text-white/75 transition-colors hover:bg-white/[0.06] disabled:opacity-50 sm:gap-2 sm:px-3 sm:text-sm"><Trash2 className="h-4 w-4 shrink-0"/>Remover registro</button></div>
      </fieldset>

      {!canEdit ? <p className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-xs text-white/45">Somente leitura: {activeEntry ? `este registro pertence a ${profileData.find((item) => item.slug === profile)?.name}.` : `você não pode editar o perfil ${profileData.find((item) => item.slug === profile)?.name}.`}</p> : <p className="text-xs leading-relaxed text-white/40">Você pode salvar só a nota, só o comentário ou apenas marcar a série como assistida ou quero ver.</p>}
    </section>
  );
}
