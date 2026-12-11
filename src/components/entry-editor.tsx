"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Trash2, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, ratingColor, formatRating } from "@/lib/utils";

type ProfileSlug = "nicolas" | "ester";

export type EntryEditorInitial = {
  status: "WATCHED" | "WATCHLIST";
  rating: number | null;
  reviewText: string;
  watchedDate: string | null; // yyyy-mm-dd
  isFavorite: boolean;
};

type Props = {
  locale: "pt-BR" | "en";
  movieId: string;
  profile: { slug: ProfileSlug; displayName: string };
  initial: EntryEditorInitial;
  onSaved?: () => void;
};

const labels = {
  "pt-BR": {
    status: "Status",
    watched: "Assistido",
    watchlist: "Watchlist",
    rating: "Nota (0-10)",
    watchedDate: "Data",
    review: "Review (opcional)",
    save: "Salvar",
    saving: "Salvando...",
    remove: "Remover entrada",
    removing: "Removendo...",
    favorite: "Favorito",
    saved: "Salvo!",
    removed: "Removida.",
    confirmRemove: "Remover a entrada deste perfil para este filme?",
    error: "Não foi possível salvar.",
  },
  en: {
    status: "Status",
    watched: "Watched",
    watchlist: "Watchlist",
    rating: "Rating (0-10)",
    watchedDate: "Date",
    review: "Review (optional)",
    save: "Save",
    saving: "Saving...",
    remove: "Remove entry",
    removing: "Removing...",
    favorite: "Favorite",
    saved: "Saved!",
    removed: "Removed.",
    confirmRemove: "Remove this profile's entry for this movie?",
    error: "Could not save.",
  },
} as const;

function clampRatingInput(v: string): string {
  if (v === "") return "";
  const n = Number(v.replace(",", "."));
  if (Number.isNaN(n)) return v;
  const clamped = Math.max(0, Math.min(10, n));
  return String(Math.round(clamped * 10) / 10);
}

function toNullableRating(v: string): number | null {
  const t = v.trim();
  if (!t) return null;
  const n = Number(t.replace(",", "."));
  if (Number.isNaN(n)) return null;
  return Math.max(0, Math.min(10, Math.round(n * 10) / 10));
}

export function EntryEditor({ locale, movieId, profile, initial, onSaved }: Props) {
  const router = useRouter();
  const t = labels[locale] ?? labels["pt-BR"];
  const [status, setStatus] = useState<"WATCHED" | "WATCHLIST">(initial.status);
  const [rating, setRating] = useState<string>(initial.rating != null ? String(initial.rating) : "");
  const [watchedDate, setWatchedDate] = useState<string>(initial.watchedDate ?? "");
  const [reviewText, setReviewText] = useState<string>(initial.reviewText ?? "");
  const [isFavorite, setIsFavorite] = useState<boolean>(!!initial.isFavorite);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const numericRating = toNullableRating(rating);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      const res = await fetch(`/api/movies/${movieId}/entries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileSlug: profile.slug,
          status,
          rating: numericRating,
          watchedDate: watchedDate || null,
          reviewText: reviewText.trim() || null,
          reviewShort: null,
          isFavorite,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string })?.error || t.error);
      setMsg(t.saved);
      onSaved?.();
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t.error;
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (!confirm(t.confirmRemove)) return;
    setRemoving(true);
    setMsg(null);
    setError(null);
    try {
      const res = await fetch(`/api/movies/${movieId}/entries?profile=${profile.slug}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string })?.error || t.error);
      setMsg(t.removed);
      onSaved?.();
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t.error;
      setError(message);
    } finally {
      setRemoving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] uppercase tracking-wider text-white/45">{t.status}</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "WATCHED" | "WATCHLIST")}
            className="w-full h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#e50914]/60"
          >
            <option value="WATCHED" className="bg-[#141414]">{t.watched}</option>
            <option value="WATCHLIST" className="bg-[#141414]">{t.watchlist}</option>
          </select>
        </label>

        <label className="block">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wider text-white/45">{t.rating}</span>
            <span className="text-xs font-semibold" style={{ color: numericRating != null ? ratingColor(numericRating) : "rgba(255,255,255,0.35)" }}>
              {numericRating != null ? formatRating(numericRating) : "—"}
            </span>
          </div>
          <Input
            type="number"
            min={0}
            max={10}
            step={0.1}
            inputMode="decimal"
            value={rating}
            onChange={(e) => setRating(clampRatingInput(e.target.value))}
            placeholder="8.5"
            className="bg-white/[0.04] border-white/10"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
        <label className="block">
          <span className="mb-1 block text-[11px] uppercase tracking-wider text-white/45">{t.watchedDate}</span>
          <Input
            type="date"
            value={watchedDate}
            onChange={(e) => setWatchedDate(e.target.value)}
            className="bg-white/[0.04] border-white/10"
          />
        </label>

        <button
          type="button"
          onClick={() => setIsFavorite((v) => !v)}
          className={cn(
            "h-10 px-3 rounded-xl border text-sm inline-flex items-center gap-2 transition-colors",
            isFavorite
              ? "border-rose-400/30 bg-rose-500/10 text-rose-200"
              : "border-white/10 bg-white/[0.03] text-white/65 hover:text-white hover:bg-white/[0.06]"
          )}
          aria-pressed={isFavorite}
        >
          <Heart className={cn("h-4 w-4", isFavorite && "fill-current")} />
          {t.favorite}
        </button>
      </div>

      <label className="block">
        <span className="mb-1 block text-[11px] uppercase tracking-wider text-white/45">{t.review}</span>
        <textarea
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          rows={4}
          maxLength={5000}
          placeholder="..."
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-white/25 outline-none focus:border-[#e50914]/60 resize-y min-h-[96px]"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="submit" disabled={saving || removing} className="bg-[#e50914] hover:bg-[#f6121d] text-white">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          {saving ? t.saving : t.save}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={saving || removing}
          onClick={handleRemove}
          className="text-white/60 hover:text-red-200 hover:bg-red-500/10"
        >
          {removing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
          {removing ? t.removing : t.remove}
        </Button>
        {msg ? <span className="text-xs text-emerald-300/90">{msg}</span> : null}
        {error ? <span className="text-xs text-rose-300/90">{error}</span> : null}
      </div>
    </form>
  );
}
