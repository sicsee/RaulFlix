"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { useToast } from "@/components/toast-provider";

export function DeleteMovieButton({
  movieId,
  label,
  confirmMessage,
  className = "",
}: {
  movieId: string;
  label: string;
  confirmMessage: string;
  className?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  async function onDelete() {
    if (!confirm(confirmMessage)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/movies/${movieId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as any).error || "DELETE_FAILED");
      toast.success("Filme excluído.");
      router.push("/movies");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível excluir o filme.");
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onDelete}
      disabled={loading}
      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-rose-500/30 text-rose-300 text-sm hover:bg-rose-500/10 transition disabled:opacity-50 ${className}`}
    >
      {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
      {label}
    </button>
  );
}
