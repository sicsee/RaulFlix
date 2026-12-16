"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Bookmark, Eye, Trash2, Trophy, Users, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { RatingStars } from "@/components/rating-stars";
import { useToast } from "@/components/toast-provider";

type ProfileSlug = "nicolas" | "ester";
type EntryStatus = "WATCHED" | "WATCHLIST" | "DROPPED";

export type MovieDetailEntry = {
  id: string;
  status: EntryStatus;
  rating: number | null;
  reviewShort: string | null;
  reviewLong: string | null;
  watchedDate: string | null;
  isFavorite: boolean;
  updatedAt: string;
  profile: { id: string; slug: ProfileSlug; name: string; avatarColor: string | null; avatarUrl?: string | null };
};

/** Flat/loose shape accepted for backward/forward compatibility (e.g. page.tsx mapper). */
export type MovieDetailEntryInput = {
  id?: string;
  status?: EntryStatus | string | null;
  rating?: number | null;
  reviewShort?: string | null;
  reviewLong?: string | null;
  reviewText?: string | null;
  review?: string | null;
  watchedDate?: string | null;
  watchedAt?: string | null;
  isFavorite?: boolean | null;
  updatedAt?: string | null;
  profileSlug?: string | null;
  displayName?: string | null;
  avatarColor?: string | null;
  profile?: { id?: string; slug?: string | null; name?: string | null; avatarColor?: string | null } | null;
  profileAvatarUrl?: string | null;
};

type Props = {
  movieId: string;
  /** Preferred prop name (matches page.tsx). */
  entries?: MovieDetailEntryInput[];
  /** Legacy prop name (backward compat). */
  initialEntries?: MovieDetailEntryInput[];
  locale?: "pt" | "en";
  accountProfile: ProfileSlug;
  isAdmin: boolean;
  /** Perfis que já possuem este filme no Top 10. */
  top10Slugs?: ProfileSlug[];
};

type Draft = {
  status: "WATCHED" | "WATCHLIST";
  rating: number | null;
  watchedDate: string;
  review: string;
  isFavorite: boolean;
};

const COPY = {
  pt: {
    heading: "Sua avaliação",
    who: "Quem está avaliando?",
    watched: "Assistido",
    watchlist: "Quero ver",
    favorite: "Favorito",
    removeFavorite: "Favorito",
    rating: "Sua nota",
    watchedDate: "Data (opcional)",
    review: "Comentário (opcional)",
    reviewPlaceholder: "O que você achou do filme?",
    save: "Salvar avaliação",
    saveBoth: "Salvar para os dois",
    saving: "Salvando...",
    remove: "Remover registro",
    removing: "Removendo...",
    saved: "Avaliação salva.",
    savedBoth: "Avaliação salva para os dois.",
    removed: "Registro removido.",
    saveError: "Não foi possível salvar.",
    removeError: "Não foi possível remover.",
    hint: "Dica: você pode salvar só a nota, só o comentário ou só marcar como assistido/quero ver.",
    together: "Vimos juntos",
    togetherHint: "A mesma avaliação será salva para Nicolas e Ester.",
    addToTop10: "Top 10",
    inTop10: "No Top 10",
    top10Limit: "Este perfil já tem 10 filmes no Top 10.",
    top10Error: "Não foi possível atualizar o Top 10.",
    top10Added: "Filme adicionado ao Top 10.",
    top10Removed: "Filme removido do Top 10.",
    noEntry: "Sem avaliação ainda",
    editingFor: "Avaliando como",
    synced: "Mesma nota para os dois",
  },
  en: {
    heading: "Your review",
    who: "Who's rating?",
    watched: "Watched",
    watchlist: "Watchlist",
    favorite: "Favorite",
    removeFavorite: "Favorite",
    rating: "Your rating",
    watchedDate: "Date (optional)",
    review: "Comment (optional)",
    reviewPlaceholder: "What did you think of the movie?",
    save: "Save review",
    saveBoth: "Save for both",
    saving: "Saving...",
    remove: "Remove entry",
    removing: "Removing...",
    saved: "Review saved.",
    savedBoth: "Review saved for both.",
    removed: "Entry removed.",
    saveError: "Could not save.",
    removeError: "Could not remove.",
    hint: "Tip: you can save just a rating, just a comment, or just mark as watched/watchlist.",
    together: "Watched together",
    togetherHint: "The same review will be saved for both Nicolas and Ester.",
    addToTop10: "Top 10",
    inTop10: "In Top 10",
    top10Limit: "This profile already has 10 movies in Top 10.",
    top10Error: "Could not update Top 10.",
    top10Added: "Movie added to Top 10.",
    top10Removed: "Movie removed from Top 10.",
    noEntry: "No review yet",
    editingFor: "Rating as",
    synced: "Same rating for both",
  },
} as const;

function isProfileSlug(value: unknown): value is ProfileSlug {
  return value === "nicolas" || value === "ester";
}

function defaultProfileName(slug: ProfileSlug): string {
  return slug === "nicolas" ? "Nicolas" : "Ester";
}

function defaultAvatarColor(slug: ProfileSlug): string {
  return slug === "nicolas" ? "#7FAE93" : "#D4A0A0";
}

function normalizeStatus(value: unknown): EntryStatus {
  return value === "WATCHLIST" || value === "DROPPED" ? value : "WATCHED";
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) return Number(value);
  return null;
}

function normalizeDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const s = value.trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : s.slice(0, 10);
}

function normalizeEntry(raw: MovieDetailEntryInput): MovieDetailEntry | null {
  const slugCandidate = raw.profile?.slug ?? raw.profileSlug ?? null;
  if (!isProfileSlug(slugCandidate)) return null;
  const slug = slugCandidate;

  const name = asString(raw.profile?.name) ?? asString(raw.displayName) ?? defaultProfileName(slug);
  const avatarColor = asString(raw.profile?.avatarColor) ?? asString(raw.avatarColor) ?? defaultAvatarColor(slug);
  const profileId = asString(raw.profile?.id) ?? `profile-${slug}`;
  const id = asString(raw.id) ?? `entry-${slug}`;
  const review = asString(raw.reviewLong) ?? asString(raw.reviewShort) ?? asString(raw.reviewText) ?? asString(raw.review);

  return {
    id,
    status: normalizeStatus(raw.status),
    rating: asNumber(raw.rating),
    reviewShort: asString(raw.reviewShort),
    reviewLong: review,
    watchedDate: normalizeDate(raw.watchedDate ?? raw.watchedAt),
    isFavorite: Boolean(raw.isFavorite),
    updatedAt: asString(raw.updatedAt) ?? new Date(0).toISOString(),
    profile: { id: profileId, slug, name, avatarColor, avatarUrl: raw.profileAvatarUrl },
  };
}

function toDraft(entry?: MovieDetailEntry | null): Draft {
  return {
    status: entry?.status === "WATCHLIST" ? "WATCHLIST" : "WATCHED",
    rating: entry?.rating ?? null,
    watchedDate: entry?.watchedDate ?? "",
    review: entry?.reviewLong ?? entry?.reviewShort ?? "",
    isFavorite: Boolean(entry?.isFavorite),
  };
}

function hasMeaningfulDraft(draft: Draft): boolean {
  return (
    draft.status === "WATCHLIST" ||
    draft.rating != null ||
    draft.watchedDate.trim() !== "" ||
    draft.review.trim() !== "" ||
    draft.isFavorite
  );
}

function draftPayload(draft: Draft) {
  const safeRating = draft.rating == null ? null : Math.max(0, Math.min(10, Math.round(draft.rating * 10) / 10));
  return {
    status: draft.status,
    rating: safeRating,
    watchedDate: draft.watchedDate || null,
    reviewShort: draft.review.trim() || null,
    reviewLong: null,
    isFavorite: draft.isFavorite,
  };
}

export function MovieDetailActions({
  movieId,
  entries,
  initialEntries,
  locale = "pt",
  top10Slugs,
  accountProfile,
  isAdmin,
}: Props) {
  const t = COPY[locale];
  const toast = useToast();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [activeSlug, setActiveSlug] = useState<ProfileSlug>(accountProfile);
  const [watchedTogether, setWatchedTogether] = useState(false);

  const sourceEntries = (entries ?? initialEntries ?? []) as MovieDetailEntryInput[];
  const normalizedInitial = useMemo(() => {
    const out: MovieDetailEntry[] = [];
    for (const raw of sourceEntries) {
      const n = normalizeEntry(raw);
      if (n) out.push(n);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(sourceEntries)]);

  const [entryBySlug, setEntryBySlug] = useState<Partial<Record<ProfileSlug, MovieDetailEntry>>>(() => {
    const map: Partial<Record<ProfileSlug, MovieDetailEntry>> = {};
    for (const e of normalizedInitial) map[e.profile.slug] = e;
    return map;
  });

  const [drafts, setDrafts] = useState<Record<ProfileSlug, Draft>>(() => ({
    nicolas: toDraft(normalizedInitial.find((e) => e.profile.slug === "nicolas")),
    ester: toDraft(normalizedInitial.find((e) => e.profile.slug === "ester")),
  }));

  useEffect(() => {
    const map: Partial<Record<ProfileSlug, MovieDetailEntry>> = {};
    for (const e of normalizedInitial) map[e.profile.slug] = e;
    setEntryBySlug(map);
    setDrafts({
      nicolas: toDraft(map.nicolas),
      ester: toDraft(map.ester),
    });
  }, [normalizedInitial]);

  const activeEntry = entryBySlug[activeSlug] ?? null;
  const activeDraft = drafts[activeSlug];

  function updateDraft(slug: ProfileSlug, patch: Partial<Draft>) {
    setDrafts((prev) => ({
      ...prev,
      [slug]: { ...(prev[slug] ?? toDraft(entryBySlug[slug])), ...patch },
    }));
  }

  function handleSelectProfile(slug: ProfileSlug) {
    setActiveSlug(slug);
  }

  function handleToggleTogether() {
    setWatchedTogether((prev) => {
      const next = !prev;
      if (next) {
        // Sync the other profile's draft to the currently active one for clarity.
        setDrafts((d) => {
          const source = { ...d[activeSlug] };
          if (source.status !== "WATCHED") source.status = "WATCHED";
          return { nicolas: { ...source }, ester: { ...source } };
        });
      }
      return next;
    });
  }

  function handleUpdateActive(patch: Partial<Draft>) {
    if (watchedTogether) {
      setDrafts((prev) => ({
        nicolas: { ...prev.nicolas, ...patch },
        ester: { ...prev.ester, ...patch },
      }));
    } else {
      updateDraft(activeSlug, patch);
    }
  }

  async function persistOne(slug: ProfileSlug, draft: Draft) {
    const res = await fetch(`/api/movies/${movieId}/entries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileSlug: slug, ...draftPayload(draft) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { error?: string })?.error || "SAVE_FAILED");
    const saved = (data as { entry?: MovieDetailEntryInput | null })?.entry;
    return saved ? normalizeEntry(saved) : null;
  }

  async function handleSave() {
    const targets: ProfileSlug[] = watchedTogether ? ["nicolas", "ester"] : [activeSlug];
    const draftsToSave = targets.map((slug) => ({ slug, draft: drafts[slug] }));

    setSaving(true);
    try {
      const results = await Promise.all(draftsToSave.map(({ slug, draft }) => persistOne(slug, draft)));
      setEntryBySlug((prev) => {
        const next = { ...prev };
        results.forEach((saved, i) => {
          const slug = draftsToSave[i].slug;
          if (saved) next[slug] = saved;
          else {
            // Fallback local merge so UI stays consistent even if API omits entry.
            const d = draftsToSave[i].draft;
            const existing = next[slug];
            next[slug] = {
              id: existing?.id ?? `entry-${slug}`,
              status: d.status,
              rating: d.rating,
              reviewShort: d.review.trim() || null,
              reviewLong: d.review.trim() || null,
              watchedDate: d.watchedDate || null,
              isFavorite: d.isFavorite,
              updatedAt: new Date().toISOString(),
              profile: existing?.profile ?? {
                id: `profile-${slug}`,
                slug,
                name: defaultProfileName(slug),
                avatarColor: defaultAvatarColor(slug),
              },
            };
          }
        });
        return next;
      });
      toast.success(watchedTogether ? t.savedBoth : t.saved);
      router.refresh();
    } catch {
      toast.error(t.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    const slug = activeSlug;
    const entry = entryBySlug[slug];
    if (!entry) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/movies/${movieId}/entries?profile=${slug}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string })?.error || "REMOVE_FAILED");

      setEntryBySlug((prev) => {
        const next = { ...prev };
        delete next[slug];
        return next;
      });
      setDrafts((prev) => ({ ...prev, [slug]: toDraft(null) }));
      // If together mode was on, keep the other profile intact but turn off together to avoid confusion.
      if (watchedTogether) setWatchedTogether(false);
      toast.success(t.removed);
      router.refresh();
    } catch {
      toast.error(t.removeError);
    } finally {
      setSaving(false);
    }
  }

  // ---- Top 10 (per active profile) ----
  const [top10Set, setTop10Set] = useState<Set<ProfileSlug>>(() => new Set(top10Slugs ?? []));
  const [top10Busy, setTop10Busy] = useState<ProfileSlug | null>(null);

  useEffect(() => {
    if (top10Slugs) setTop10Set(new Set(top10Slugs));
  }, [top10Slugs?.join(",")]);

  async function toggleTop10(slug: ProfileSlug) {
    if (top10Busy) return;
    setTop10Busy(slug);
    try {
      const isIn = top10Set.has(slug);
      if (isIn) {
        const res = await fetch(`/api/movies/${movieId}/top10?profile=${slug}`, { method: "DELETE" });
        if (!res.ok) throw new Error("TOP10_REMOVE_FAILED");
        setTop10Set((prev) => { const n = new Set(prev); n.delete(slug); return n; });
      } else {
        const res = await fetch(`/api/movies/${movieId}/top10`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileSlug: slug }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const err = (data as { error?: string })?.error;
          toast.error(err === "TOP10_LIMIT" ? t.top10Limit : t.top10Error);
          return;
        }
        setTop10Set((prev) => new Set([...prev, slug]));
      }
      toast.success(isIn ? t.top10Removed : t.top10Added);
      router.refresh();
    } catch {
      toast.error(t.top10Error);
    } finally {
      setTop10Busy(null);
    }
  }

  const profiles: Array<{ slug: ProfileSlug; name: string; color: string }> = [
    { slug: "nicolas", name: "Nicolas", color: "#7FAE93" },
    { slug: "ester", name: "Ester", color: "#D4A0A0" },
  ];

  const activeProfileMeta = profiles.find((p) => p.slug === activeSlug)!;
  const inTop10 = top10Set.has(activeSlug);
  const canSave = hasMeaningfulDraft(activeDraft) || Boolean(activeEntry);
  const canEditActive = isAdmin || activeSlug === accountProfile;

  return (
    <div className="space-y-5">
      <div className="rounded-[1.5rem] border border-white/[0.06] bg-[#161413]/80 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">{t.heading}</p>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-[#F5F1EB]">{t.who}</h2>
          </div>
          <button
            type="button"
            onClick={() => toggleTop10(activeSlug)}
            disabled={!canEditActive || top10Busy === activeSlug}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors disabled:opacity-60",
              inTop10
                ? "border-[#d8a86d]/30 bg-[#d8a86d]/12 text-[#f2d8b6]"
                : "border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.06]",
            )}
            title={inTop10 ? t.inTop10 : t.addToTop10}
          >
            {top10Busy === activeSlug ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
            <span className="hidden sm:inline">{inTop10 ? t.inTop10 : t.addToTop10}</span>
            <span className="sm:hidden">Top 10</span>
          </button>
        </div>

        {/* Person selector */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {profiles.map((p) => {
            const isActive = activeSlug === p.slug;
            const entry = entryBySlug[p.slug];
            const hasEntry = Boolean(entry);
            const rating = entry?.rating;
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => handleSelectProfile(p.slug)}
                className={cn(
                  "relative flex items-center gap-3 rounded-2xl border p-3 text-left transition-all",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A84C]/50",
                  isActive
                    ? "border-white/20 bg-white/[0.08] shadow-[0_0_0_1px_rgba(255,255,255,0.04)]"
                    : "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05]",
                )}
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-[#0F0D0C]"
                  style={{ backgroundColor: p.color }}
                >
                  {p.name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-[#F5F1EB]">{p.name}</span>
                  <span className="block truncate text-xs text-white/45">
                    {hasEntry
                      ? `${rating != null ? `${rating}/10` : "—"}${entry?.status === "WATCHLIST" ? ` · ${t.watchlist}` : ""}`
                      : t.noEntry}
                  </span>
                </span>
                {isActive && (
                  <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#C9A84C]/20 text-[#E7C86A]">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <fieldset disabled={!canEditActive} className="mt-3 min-w-0 border-0 p-0 disabled:opacity-80">
        {/* Watched together toggle */}
        {isAdmin ? <>
        <button
          type="button"
          onClick={handleToggleTogether}
          className={cn(
            "mt-3 flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A84C]/50",
            watchedTogether
              ? "border-[#C9A84C]/30 bg-[#C9A84C]/[0.08]"
              : "border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.05]",
          )}
          aria-pressed={watchedTogether}
        >
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
              watchedTogether ? "border-[#C9A84C]/30 bg-[#C9A84C]/15 text-[#E7C86A]" : "border-white/10 bg-white/[0.03] text-white/50",
            )}
          >
            <Users className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-[#F5F1EB]">{t.together}</span>
            <span className="block text-xs text-white/45">{t.togetherHint}</span>
          </span>
          <span
            className={cn(
              "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
              watchedTogether ? "border-[#C9A84C]/40 bg-[#C9A84C]/40" : "border-white/10 bg-white/10",
            )}
            aria-hidden="true"
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
                watchedTogether ? "translate-x-6" : "translate-x-1",
              )}
            />
          </span>
        </button>
        </> : null}

        <div className="mt-5 space-y-5">
          {/* Status */}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-white/45">
              {watchedTogether ? t.synced : `${t.editingFor} ${activeProfileMeta.name}`}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleUpdateActive({ status: "WATCHED" })}
                className={cn(
                  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A84C]/50",
                  activeDraft.status === "WATCHED"
                    ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-100"
                    : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06]",
                )}
              >
                <Eye className="h-4 w-4" />
                {t.watched}
              </button>
              <button
                type="button"
                onClick={() => handleUpdateActive({ status: "WATCHLIST" })}
                className={cn(
                  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A84C]/50",
                  activeDraft.status === "WATCHLIST"
                    ? "border-amber-300/25 bg-amber-400/10 text-amber-100"
                    : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06]",
                )}
              >
                <Bookmark className="h-4 w-4" />
                {t.watchlist}
              </button>
            </div>
          </div>

          {/* Favorite */}
          <button
            type="button"
            onClick={() => handleUpdateActive({ isFavorite: !activeDraft.isFavorite })}
            className={cn(
              "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A84C]/50",
              activeDraft.isFavorite
                ? "border-rose-300/25 bg-rose-400/10 text-rose-100"
                : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06]",
            )}
          >
            <Heart className={cn("h-4 w-4", activeDraft.isFavorite && "fill-current")} />
            {t.favorite}
          </button>

          {/* Rating */}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-white/45">{t.rating}</p>
            <div className="rounded-2xl border border-white/[0.06] bg-black/10 p-3 sm:p-4">
              <RatingStars
                value={activeDraft.rating}
                onChange={(next) => handleUpdateActive({ rating: next })}
                max={10}
                size="lg"
              />
            </div>
          </div>

          {/* Date */}
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-white/45">
              {t.watchedDate}
            </span>
            <input
              type="date"
              value={activeDraft.watchedDate}
              onChange={(e) => handleUpdateActive({ watchedDate: e.target.value })}
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none transition-colors focus:border-[#C9A84C]/40 focus:ring-2 focus:ring-[#C9A84C]/15"
            />
          </label>

          {/* Review */}
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-white/45">
              {t.review}
            </span>
            <textarea
              value={activeDraft.review}
              onChange={(e) => handleUpdateActive({ review: e.target.value })}
              placeholder={t.reviewPlaceholder}
              rows={4}
              className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm leading-relaxed text-white placeholder:text-white/30 outline-none transition-colors focus:border-[#C9A84C]/40 focus:ring-2 focus:ring-[#C9A84C]/15"
            />
          </label>

          {/* Actions */}
          <div className="grid grid-cols-2 items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || (!canSave && !watchedTogether)}
              className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#d8a86d]/30 bg-[#d8a86d]/14 px-2 py-2.5 text-xs font-medium text-[#f2d8b6] transition-colors hover:bg-[#d8a86d]/20 disabled:opacity-60 sm:gap-2 sm:px-3 sm:text-sm"
            >
              {saving ? <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
              {saving ? t.saving : watchedTogether ? t.saveBoth : t.save}
            </button>

            <button
              type="button"
              onClick={() => void handleRemove()}
              disabled={saving || !activeEntry}
              className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2.5 text-xs text-white/75 transition-colors hover:bg-white/[0.06] disabled:opacity-50 sm:gap-2 sm:px-3 sm:text-sm"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              {t.remove}
            </button>
          </div>

          <p className="text-xs leading-relaxed text-white/40">{t.hint}</p>
        </div>
        {!canEditActive ? <p className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs text-white/45">Somente leitura: este registro pertence ao Nicolas.</p> : null}
        </fieldset>
      </div>
    </div>
  );
}

