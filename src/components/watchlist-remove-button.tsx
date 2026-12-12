"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkX, Loader2 } from "lucide-react";
import { useToast } from "@/components/toast-provider";

type Props = {
  movieId: string;
  profileSlugs: Array<"nicolas" | "ester">;
  label: string;
  successLabel: string;
  errorLabel: string;
};

export function WatchlistRemoveButton({ movieId, profileSlugs, label, successLabel, errorLabel }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  if (profileSlugs.length === 0) return null;

  async function remove() {
    setPending(true);
    try {
      const responses = await Promise.all(
        profileSlugs.map((profileSlug) =>
          fetch(`/api/movies/${movieId}/watchlist`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ profileSlug }),
          }),
        ),
      );
      if (!responses.every((response) => response.ok)) throw new Error(errorLabel);
      toast.success(successLabel);
      router.refresh();
    } catch {
      toast.error(errorLabel);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void remove()}
      disabled={pending}
      title={label}
      aria-label={label}
      className="absolute right-2 top-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-black/75 text-white shadow ring-1 ring-white/15 transition hover:bg-black disabled:opacity-60"
    >
      {pending ? <Loader2 size={16} className="animate-spin" /> : <BookmarkX size={16} />}
    </button>
  );
}
