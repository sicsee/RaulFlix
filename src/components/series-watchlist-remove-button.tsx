"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkX, Loader2 } from "lucide-react";
import { useToast } from "@/components/toast-provider";

export function SeriesWatchlistRemoveButton({ seriesId, profile, label, successLabel, errorLabel }: { seriesId: string; profile: "nicolas" | "ester"; label: string; successLabel: string; errorLabel: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  async function remove() {
    setPending(true);
    try {
      const response = await fetch(`/api/series/${seriesId}?profile=${profile}`, { method: "DELETE" });
      if (!response.ok) throw new Error(errorLabel);
      toast.success(successLabel);
      router.refresh();
    } catch {
      toast.error(errorLabel);
    } finally {
      setPending(false);
    }
  }
  return <button type="button" onClick={() => void remove()} disabled={pending} title={label} aria-label={label} className="absolute right-2 top-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-black/75 text-white shadow ring-1 ring-white/15 transition hover:bg-black disabled:opacity-60">{pending ? <Loader2 size={16} className="animate-spin"/> : <BookmarkX size={16}/>}</button>;
}
