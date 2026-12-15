"use client";

import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { useState } from "react";
import type { CuratedMovieListSlug } from "@/lib/movie-lists";
import { useToast } from "@/components/toast-provider";

type Props = {
  listKey: CuratedMovieListSlug;
  profileSlug: "nicolas" | "ester";
  initialSaved: boolean;
  locale: "pt" | "en";
  onChange?: (saved: boolean) => void;
};

export function SaveCuratedListButton({ listKey, profileSlug, initialSaved, locale, onChange }: Props) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const isPt = locale === "pt";

  async function toggle() {
    if (busy) return;
    setBusy(true);
    const nextSaved = !saved;
    setSaved(nextSaved);
    onChange?.(nextSaved);
    try {
      const response = await fetch(`/api/lists/saved/${listKey}`, {
        method: nextSaved ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileSlug }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "SAVE_FAILED");
      toast.success(nextSaved ? (isPt ? "Lista salva no perfil." : "List saved to profile.") : (isPt ? "Lista removida das salvas." : "List removed from saved."));
    } catch {
      setSaved(!nextSaved);
      onChange?.(!nextSaved);
      toast.error(isPt ? "Não foi possível salvar esta lista." : "Could not save this list.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={() => void toggle()} disabled={busy} className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-sm transition disabled:opacity-60 ${saved ? "border-[#C9A96E]/35 bg-[#C9A96E]/10 text-[#E8C97A]" : "border-white/10 text-white/65 hover:bg-white/[0.05]"}`}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
      {saved ? (isPt ? "Salva" : "Saved") : (isPt ? "Salvar lista" : "Save list")}
    </button>
  );
}
