"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { GripVertical, Plus, Trash2, Save, Search, X, Trophy, Film, Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";

type MovieLite = {
  id: string;
  title: string;
  originalTitle?: string | null;
  posterUrl?: string | null;
  releaseYear?: number | null;
};

type Props = {
  slug: string;
  canEdit: boolean;
  mediaType?: "movie" | "series";
  initial: MovieLite[];
  candidates: MovieLite[]; // movies this profile has watched / can pick from
  labels: {
    title: string;
    empty: string;
    add: string;
    save: string;
    saving: string;
    searchPlaceholder: string;
    noResults: string;
    remove: string;
    dragHint: string;
    readOnly: string;
    limitReached: string;
    saved: string;
    saveFailed: string;
  };
};

const RANK_THEMES = [
  {
    row: "border-cyan-300/25 bg-cyan-200/[0.035]",
    poster: "border-cyan-200/70 ring-1 ring-cyan-200/30 shadow-[0_0_16px_rgba(103,232,249,0.16)]",
    badge: "bg-cyan-200 text-[#0a1820] shadow-[0_0_12px_rgba(103,232,249,0.22)]",
  },
  {
    row: "border-amber-300/25 bg-amber-200/[0.035]",
    poster: "border-amber-200/70 ring-1 ring-amber-200/25 shadow-[0_0_16px_rgba(251,191,36,0.14)]",
    badge: "bg-amber-300 text-[#211606] shadow-[0_0_12px_rgba(251,191,36,0.2)]",
  },
  {
    row: "border-slate-200/20 bg-slate-100/[0.025]",
    poster: "border-slate-100/60 ring-1 ring-slate-100/20 shadow-[0_0_14px_rgba(226,232,240,0.12)]",
    badge: "bg-slate-200 text-[#1a1c20]",
  },
  {
    row: "border-orange-300/20 bg-orange-200/[0.025]",
    poster: "border-orange-300/50 ring-1 ring-orange-200/15",
    badge: "bg-orange-300/80 text-[#201309]",
  },
  {
    row: "border-white/[0.07] bg-white/[0.025]",
    poster: "border-white/[0.12]",
    badge: "bg-white/[0.06] text-white/55 ring-1 ring-white/[0.06]",
  },
] as const;

function rankTheme(index: number) {
  return RANK_THEMES[Math.min(index, RANK_THEMES.length - 1)];
}

export function ProfileTop10({ slug, canEdit, initial, candidates, labels, mediaType = "movie" }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<MovieLite[]>(initial.slice(0, 10));
  const initialSignature = initial.map((movie) => movie.id).join("|");
  const appliedSignature = useRef(initialSignature);
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const pointerDrag = useRef<{ pointerId: number; id: string } | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    function onPointerMove(event: PointerEvent) {
      const activeDrag = pointerDrag.current;
      if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;

      const target = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>("[data-top10-id]");
      const overId = target?.dataset.top10Id;
      if (!overId || overId === activeDrag.id) return;

      setItems((current) => {
        const from = current.findIndex((item) => item.id === activeDrag.id);
        const to = current.findIndex((item) => item.id === overId);
        if (from < 0 || to < 0 || from === to) return current;
        const next = [...current];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      });
    }

    function onPointerEnd(event: PointerEvent) {
      if (pointerDrag.current?.pointerId !== event.pointerId) return;
      pointerDrag.current = null;
      setDraggingId(null);
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
    };
  }, []);

  useEffect(() => {
    if (appliedSignature.current === initialSignature) return;
    appliedSignature.current = initialSignature;
    setItems(initial.slice(0, 10));
  }, [initial, initialSignature]);

  const available = useMemo(() => {
    const selected = new Set(items.map((i) => i.id));
    const q = query.trim().toLowerCase();
    return candidates
      .filter((m) => !selected.has(m.id))
      .filter((m) => {
        if (!q) return true;
        return (
          m.title.toLowerCase().includes(q) ||
          (m.originalTitle ?? "").toLowerCase().includes(q)
        );
      })
      .slice(0, 24);
  }, [candidates, items, query]);

  function add(movie: MovieLite) {
    if (items.length >= 10) return;
    if (items.some((i) => i.id === movie.id)) return;
    setItems((prev) => [...prev, movie]);
    setQuery("");
  }

  function remove(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function move(from: number, to: number) {
    setItems((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function onDragStart(id: string) {
    setDraggingId(id);
  }
  function onDragOver(e: React.DragEvent, overId: string) {
    e.preventDefault();
    if (!draggingId || draggingId === overId) return;
    const from = items.findIndex((i) => i.id === draggingId);
    const to = items.findIndex((i) => i.id === overId);
    if (from < 0 || to < 0 || from === to) return;
    move(from, to);
  }
  function onDragEnd() {
    setDraggingId(null);
  }

  function save() {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/profiles/${slug}/${mediaType === "series" ? "series-top10" : "top10"}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(mediaType === "series" ? { seriesIds: items.map((i) => i.id) } : { movieIds: items.map((i) => i.id) }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error((data as { error?: string })?.error || "SAVE_FAILED");
        }
        toast.success(labels.saved);
        setEditing(false);
        router.refresh();
      } catch (err) {
        toast.error(labels.saveFailed);
      }
    });
  }

  if (!editing) return <section className="space-y-4 rounded-2xl border border-white/[0.07] bg-[#161618]/70 p-4 sm:p-6">
    <div className="flex items-center justify-between gap-3"><p className="text-sm text-white/45">{items.length}/10 {mediaType === "series" ? "séries" : "filmes"}</p>{canEdit ? <Button type="button" onClick={() => setEditing(true)} className="h-9 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white hover:bg-white/[0.08]">Editar Top 10</Button> : null}</div>
    {items.length ? <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3 lg:grid-cols-8 xl:grid-cols-10">{items.map((movie, index) => <article key={movie.id} className="min-w-0"><div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">{movie.posterUrl ? <Image src={movie.posterUrl} alt={movie.title} fill sizes="(max-width:640px) 30vw, (max-width:1024px) 18vw, 12vw" className="object-cover"/> : null}<span className="absolute left-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full border border-white/25 bg-black/75 text-xs font-bold text-white shadow-lg" aria-label={`Posição ${index + 1}`}>{index + 1}</span></div><p className="mt-1.5 truncate text-xs font-medium text-[#F5F1EB]">{movie.title}</p><p className="text-[10px] text-white/40">{movie.releaseYear ?? "—"}</p></article>)}</div> : <p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-white/50">{labels.empty}</p>}
  </section>;

  return (
    <div className="space-y-5 rounded-2xl border border-white/[0.07] bg-[#161618]/70 p-4 sm:p-6 backdrop-blur-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D4A24C]/12 text-[#D4A24C] ring-1 ring-[#D4A24C]/20">
              <Trophy className="h-4 w-4" />
            </span>
            <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#F5F1EB]" style={{ fontFamily: "var(--font-display)" }}>
              {labels.title}
            </h2>
            <span className="ml-1 rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium tabular-nums text-white/45 ring-1 ring-white/[0.06]">
              {items.length}/10
            </span>
          </div>
          <p className="mt-2 text-sm text-[#A1A1AA]">{canEdit ? labels.dragHint : labels.readOnly}</p>
        </div>

        {canEdit ? <div className="flex gap-2"><Button type="button" onClick={() => setEditing(false)} className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white hover:bg-white/[0.08]">Cancelar</Button><Button
          type="button"
          onClick={save}
          disabled={isPending}
          className="h-10 shrink-0 rounded-xl bg-[#B56B6B] px-5 text-sm font-semibold text-white hover:bg-[#C27A7A]"
        >
          <Save className="mr-2 h-4 w-4" />
          {isPending ? labels.saving : labels.save}
        </Button></div> : null}
      </div>

      {/* Current top 10 list */}
      <div className="space-y-2">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/[0.1] bg-white/[0.015] px-6 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.04] text-white/35 ring-1 ring-white/[0.06]">
              {mediaType === "series" ? <Tv className="h-5 w-5" /> : <Film className="h-5 w-5" />}
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#A1A1AA]">{labels.empty}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((movie, index) => (
              <li
                key={movie.id}
                data-top10-id={movie.id}
                draggable={canEdit}
                onDragStart={() => canEdit && onDragStart(movie.id)}
                onDragOver={(e) => canEdit && onDragOver(e, movie.id)}
                onDragEnd={onDragEnd}
                className={cn(
                  "group flex items-center gap-3 rounded-xl border p-2 pr-3 transition-colors",
                  rankTheme(index).row,
                  draggingId === movie.id ? "opacity-50 ring-1 ring-[#D4A24C]/40" : "hover:bg-white/[0.045]",
                )}
              >
                {canEdit ? <button
                  type="button"
                  onPointerDown={(event) => {
                    if (event.pointerType === "mouse") return;
                    event.preventDefault();
                    pointerDrag.current = { pointerId: event.pointerId, id: movie.id };
                    setDraggingId(movie.id);
                  }}
                  className="inline-flex h-9 w-9 shrink-0 touch-none cursor-grab items-center justify-center rounded-xl text-white/30 hover:bg-white/[0.05] hover:text-white/60 active:cursor-grabbing"
                  aria-label="Drag"
                  tabIndex={-1}
                >
                  <GripVertical className="h-4 w-4" />
                </button> : <span className="h-9 w-9 shrink-0" />}

                <span className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums",
                  rankTheme(index).badge,
                )}>
                  {index + 1}
                </span>

                <div className={cn(
                  "relative h-[78px] w-[52px] shrink-0 overflow-hidden rounded-lg border-2 bg-white/[0.04] ring-white/[0.06]",
                  rankTheme(index).poster,
                )}>
                  {movie.posterUrl ? (
                    <Image
                      src={movie.posterUrl}
                      alt={movie.title}
                      fill
                      sizes="52px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-white/20">
                      <Film className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#F5F1EB]">{movie.title}</p>
                  <p className="truncate text-[11px] text-white/35">
                    {movie.releaseYear ?? "—"}{movie.originalTitle && movie.originalTitle !== movie.title ? ` · ${movie.originalTitle}` : ""}
                  </p>
                </div>

                {canEdit ? <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, index - 1)}
                    disabled={index === 0}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white/30 transition hover:bg-white/[0.06] hover:text-white/70 disabled:opacity-30 disabled:hover:bg-transparent"
                    aria-label="Move up"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 14 6-6 6 6"/></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, index + 1)}
                    disabled={index === items.length - 1}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white/30 transition hover:bg-white/[0.06] hover:text-white/70 disabled:opacity-30 disabled:hover:bg-transparent"
                    aria-label="Move down"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 10 6 6 6-6"/></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(movie.id)}
                    className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-xl text-white/30 transition hover:bg-red-500/10 hover:text-red-300"
                    aria-label={labels.remove}
                    title={labels.remove}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div> : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Picker */}
      {canEdit ? <div className="border-t border-white/[0.06] pt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            disabled={items.length >= 10}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border px-4 text-sm font-medium transition",
              items.length >= 10
                ? "cursor-not-allowed border-white/[0.06] bg-white/[0.02] text-white/30"
                : "border-white/[0.1] bg-white/[0.03] text-[#F5F1EB] hover:bg-white/[0.06]",
            )}
          >
            <Plus className="h-4 w-4 text-[#D4A24C]" />
              {items.length >= 10 ? labels.limitReached : labels.add}
          </button>

        </div>

        {pickerOpen && items.length < 10 && (
          <div className="mt-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={labels.searchPlaceholder}
                className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#111113] py-2 pl-10 pr-10 text-sm text-[#F5F1EB] placeholder:text-white/30 outline-none transition focus:border-[#D4A24C]/40 focus:ring-2 focus:ring-[#D4A24C]/15"
                autoFocus
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-white/35 hover:bg-white/[0.06] hover:text-white/70"
                  aria-label="Limpar"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {available.length === 0 ? (
              <p className="rounded-xl border border-white/[0.05] bg-white/[0.015] px-4 py-6 text-center text-sm text-[#A1A1AA]">
                {labels.noResults}
              </p>
            ) : (
              <ul className="grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {available.map((movie) => (
                  <li key={movie.id}>
                    <button
                      type="button"
                      onClick={() => add(movie)}
                      className="group flex w-full items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2 text-left transition hover:border-[#D4A24C]/25 hover:bg-[#D4A24C]/[0.05]"
                    >
                      <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md bg-white/[0.04] ring-1 ring-white/[0.06]">
                        {movie.posterUrl ? (
                          <Image
                            src={movie.posterUrl}
                            alt={movie.title}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-white/20">
                            <Film className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#F5F1EB] group-hover:text-white">{movie.title}</p>
                        <p className="truncate text-[11px] text-white/35">
                          {movie.releaseYear ?? "—"}
                        </p>
                      </div>
                      <span className="mr-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.04] text-white/35 ring-1 ring-white/[0.06] transition group-hover:bg-[#D4A24C]/15 group-hover:text-[#D4A24C]">
                        <Plus className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div> : null}
    </div>
  );
}
