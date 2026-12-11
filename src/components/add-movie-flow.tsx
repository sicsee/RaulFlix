"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  Search,
  Star,
  Heart,
  BookmarkPlus,
  Eye,
  Loader2,
  Plus,
  X,
  Check,
  ArrowLeft,
  Film,
  SlidersHorizontal,
  Clapperboard,
  Calendar,
  Clock,
  Users,
} from "lucide-react";
import { RatingStars } from "@/components/rating-stars";
import { tmdbImage } from "@/lib/tmdb-image";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/modal";
import { playUiSound } from "@/lib/ui-sounds";
import { useToast } from "@/components/toast-provider";

type ProfileSlug = "nicolas" | "ester";
type EntryStatus = "WATCHED" | "WATCHLIST";

type SearchResult = {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
};

type MovieDetails = {
  tmdbId: number;
  title: string;
  originalTitle: string;
  overview: string | null;
  originalLanguage: string | null;
  releaseDate: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  runtime: number | null;
  genres: string[];
  voteAverage: number | null;
  voteCount: number | null;
};

type ProfileEntryDraft = {
  enabled: boolean;
  status: EntryStatus;
  rating: number | null;
  reviewShort: string;
  watchedDate: string;
  isFavorite: boolean;
};

type Draft = {
  nicolas: ProfileEntryDraft;
  ester: ProfileEntryDraft;
  tags: string[];
};

type T = {
  searchTitle: string;
  searchSubtitle: string;
  searchPlaceholder: string;
  searchButton: string;
  searching: string;
  noResults: string;
  noResultsHint: string;
  addMovie: string;
  selected: string;
  change: string;
  year: string;
  runtime: string;
  tmdb: string;
  profiles: string;
  profilesHint: string;
  enableProfile: string;
  status: string;
  watched: string;
  watchlist: string;
  watchedDate: string;
  rating: string;
  review: string;
  reviewPlaceholder: string;
  favorite: string;
  tags: string;
  tagsPlaceholder: string;
  addTag: string;
  save: string;
  saving: string;
  cancel: string;
  saveSuccess: string;
  saveError: string;
  minOneProfile: string;
  configureFirst: string;
  back: string;
  preview: string;
  noOverview: string;
  together: string;
  togetherHint: string;
};

const pt: T = {
  searchTitle: "Adicionar filme",
  searchSubtitle: "Busque no TMDB, escolha o filme e registre as notas de cada perfil.",
  searchPlaceholder: "Buscar por título...",
  searchButton: "Buscar",
  searching: "Buscando...",
  noResults: "Nenhum resultado encontrado.",
  noResultsHint: "Tente outro título ou confira a grafia.",
  addMovie: "Adicionar",
  selected: "Filme selecionado",
  change: "Trocar filme",
  year: "Ano",
  runtime: "Duração",
  tmdb: "TMDB",
  profiles: "Perfis",
  profilesHint: "Ative o perfil e preencha o que quiser (nota e review são opcionais).",
  enableProfile: "Registrar para este perfil",
  status: "Status",
  watched: "Assistido",
  watchlist: "Watchlist",
  watchedDate: "Data (assistido)",
  rating: "Nota (0-10)",
  review: "Review curta",
  reviewPlaceholder: "O que achou do filme? (opcional)",
  favorite: "Favorito",
  tags: "Tags",
  tagsPlaceholder: "Ex: conforto, animação, oscar...",
  addTag: "Adicionar",
  save: "Salvar filme",
  saving: "Salvando...",
  cancel: "Cancelar",
  saveSuccess: "Filme salvo!",
  saveError: "Não foi possível salvar o filme.",
  minOneProfile: "Ative pelo menos um perfil (Nicolas ou Ester).",
  configureFirst: "Busque e selecione um filme primeiro.",
  back: "Voltar",
  preview: "Prévia",
  noOverview: "Sem sinopse disponível.",
  together: "Vimos juntos",
  togetherHint: "O mesmo registro como assistido será salvo para Nicolas e Ester.",
};

const en: T = {
  searchTitle: "Add movie",
  searchSubtitle: "Search TMDB, pick a movie and record each profile's notes.",
  searchPlaceholder: "Search by title...",
  searchButton: "Search",
  searching: "Searching...",
  noResults: "No results found.",
  noResultsHint: "Try another title or check the spelling.",
  addMovie: "Add",
  selected: "Selected movie",
  change: "Change movie",
  year: "Year",
  runtime: "Runtime",
  tmdb: "TMDB",
  profiles: "Profiles",
  profilesHint: "Enable a profile and fill in what you want (rating and review are optional).",
  enableProfile: "Log for this profile",
  status: "Status",
  watched: "Watched",
  watchlist: "Watchlist",
  watchedDate: "Date (watched)",
  rating: "Rating (0-10)",
  review: "Short review",
  reviewPlaceholder: "What did you think? (optional)",
  favorite: "Favorite",
  tags: "Tags",
  tagsPlaceholder: "e.g. comfort, animation, oscar...",
  addTag: "Add",
  save: "Save movie",
  saving: "Saving...",
  cancel: "Cancel",
  saveSuccess: "Movie saved!",
  saveError: "Could not save the movie.",
  minOneProfile: "Enable at least one profile (Nicolas or Ester).",
  configureFirst: "Search and select a movie first.",
  back: "Back",
  preview: "Preview",
  noOverview: "No overview available.",
  together: "Watched together",
  togetherHint: "The same watched entry will be saved for Nicolas and Ester.",
};

function todayISO() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function makeDefaultProfileDraft(status: EntryStatus = "WATCHED"): ProfileEntryDraft {
  return {
    enabled: true,
    status,
    rating: null,
    reviewShort: "",
    watchedDate: status === "WATCHED" ? todayISO() : "",
    isFavorite: false,
  };
}

function makeDefaultDraft(status: EntryStatus = "WATCHED"): Draft {
  return {
    nicolas: makeDefaultProfileDraft(status),
    ester: { ...makeDefaultProfileDraft(status), enabled: status === "WATCHLIST" },
    tags: [],
  };
}

export function AddMovieFlow({
  tags,
  initialTags,
  locale,
  initialStatus = "WATCHED",
}: {
  tags?: { id: string; name: string; slug: string }[];
  initialTags?: { id: string; name: string; slug: string }[];
  locale: string;
  initialStatus?: EntryStatus;
}) {
  const toast = useToast();
  const availableTags = tags ?? initialTags ?? [];
  const t = locale === "pt" || locale.startsWith("pt-") ? pt : en;
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillTmdbId = searchParams.get("tmdbId");

  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const [selected, setSelected] = useState<MovieDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [watchedTogether, setWatchedTogether] = useState(false);

  const [draft, setDraft] = useState<Draft>(() => makeDefaultDraft(initialStatus));
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Prefill from ?tmdbId=
  useEffect(() => {
    if (!prefillTmdbId) return;
    const id = Number(prefillTmdbId);
    if (!Number.isFinite(id) || id <= 0) return;
    void selectMovieById(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillTmdbId]);

  // Typeahead: results appear while typing, with abort + debounce to keep it light.
  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setResults([]);
      setHasSearched(false);
      setSearching(false);
      setSearchError(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      setSearchError(null);
      setHasSearched(true);
      fetch(`/api/tmdb/search?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data?.error || "SEARCH_FAILED");
          return data as { results?: SearchResult[] };
        })
        .then((data) => setResults(Array.isArray(data.results) ? data.results : []))
        .catch((err: unknown) => {
          if (err instanceof Error && err.name === "AbortError") return;
          setSearchError(err instanceof Error ? err.message : t.saveError);
          setResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  async function runSearch(e?: React.FormEvent) {
    e?.preventDefault();
    const query = q.trim();
    if (query.length < 2) return;
    setSearching(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(query)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "SEARCH_FAILED");
      setResults(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : t.saveError);
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  async function selectMovieById(tmdbId: number) {
    setLoadingDetails(tmdbId);
    setSaveError(null);
    try {
      const res = await fetch(`/api/tmdb/movie?id=${tmdbId}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "DETAILS_FAILED");
      const m = data.movie as MovieDetails;
      setSelected(m);
      setModalOpen(true);
      setWatchedTogether(false);
      // reset draft when selecting a new movie (keep tags? reset to clean)
      setDraft(makeDefaultDraft(initialStatus));
      setSuccess(false);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : t.saveError);
    } finally {
      setLoadingDetails(null);
    }
  }

  function updateProfile(slug: ProfileSlug, patch: Partial<ProfileEntryDraft>) {
    setDraft((prev) => {
      if (!watchedTogether) {
        return { ...prev, [slug]: { ...prev[slug], ...patch } };
      }
      const shared = { ...prev[slug], ...patch, enabled: true };
      return { ...prev, nicolas: { ...shared }, ester: { ...shared } };
    });
  }

  function toggleWatchedTogether() {
    setWatchedTogether((current) => {
      const next = !current;
      if (next) {
        setDraft((prev) => {
          const shared = {
            ...prev.nicolas,
            enabled: true,
            status: "WATCHED" as const,
            watchedDate: prev.nicolas.watchedDate || todayISO(),
          };
          return { ...prev, nicolas: { ...shared }, ester: { ...shared } };
        });
      }
      return next;
    });
  }

  function addTag(name?: string) {
    const raw = (name ?? tagInput).trim();
    if (!raw) return;
    // normalize: keep display as typed but avoid duplicates case-insensitively
    const exists = draft.tags.some((x) => x.toLowerCase() === raw.toLowerCase());
    if (exists) {
      setTagInput("");
      return;
    }
    setDraft((prev) => ({ ...prev, tags: [...prev.tags, raw].slice(0, 20) }));
    setTagInput("");
  }

  function removeTag(name: string) {
    setDraft((prev) => ({ ...prev, tags: prev.tags.filter((x) => x !== name) }));
  }

  const canSave = useMemo(() => {
    if (!selected) return false;
    const anyEnabled = draft.nicolas.enabled || draft.ester.enabled;
    if (!anyEnabled) return false;
    // validate ratings
    for (const slug of ["nicolas", "ester"] as ProfileSlug[]) {
      const e = draft[slug];
      if (!e.enabled) continue;
      if (e.rating !== null && (!Number.isFinite(e.rating) || e.rating < 0 || e.rating > 10)) return false;
    }
    return true;
  }, [selected, draft]);

  async function onSave() {
    if (!selected) {
      setSaveError(t.configureFirst);
      toast.error(t.configureFirst);
      return;
    }
    if (!draft.nicolas.enabled && !draft.ester.enabled) {
      setSaveError(t.minOneProfile);
      toast.error(t.minOneProfile);
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSuccess(false);

    const entries = (["nicolas", "ester"] as ProfileSlug[])
      .filter((slug) => draft[slug].enabled)
      .map((slug) => {
        const e = draft[slug];
        return {
          profile: slug,
          status: e.status,
          rating: e.rating,
          reviewShort: e.reviewShort.trim() || null,
          watchedDate: e.status === "WATCHED" && e.watchedDate ? e.watchedDate : null,
          isFavorite: e.status === "WATCHED" ? e.isFavorite : false,
        };
      });
    const savedToWatchlist = entries.length > 0 && entries.every((entry) => entry.status === "WATCHLIST");

    try {
      const res = await fetch("/api/movies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tmdbId: selected.tmdbId,
          initialTags: draft.tags,
          nicolas: entries.find((e) => e.profile === "nicolas"),
          ester: entries.find((e) => e.profile === "ester"),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : t.saveError);
      }
      const movieId = data?.movie?.id as string | undefined;
      setSuccess(true);
      playUiSound("success");
      toast.success(savedToWatchlist
        ? (locale === "pt" ? "Filme adicionado à watchlist." : "Movie added to your watchlist.")
        : t.saveSuccess);
      if (movieId) {
        router.push(savedToWatchlist ? "/watchlist" : `/movies/${movieId}`);
        router.refresh();
      } else {
        router.push(savedToWatchlist ? "/watchlist" : "/movies");
        router.refresh();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : t.saveError;
      setSaveError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const suggestedTags = useMemo(() => {
    const q = tagInput.trim().toLowerCase();
    const base = availableTags.map((x) => x.name);
    const filtered = q ? base.filter((name) => name.toLowerCase().includes(q)) : base;
    // exclude already picked
    return filtered.filter((name) => !draft.tags.some((t) => t.toLowerCase() === name.toLowerCase())).slice(0, 8);
  }, [availableTags, tagInput, draft.tags]);
  const profileSlugs: ProfileSlug[] = watchedTogether ? ["nicolas"] : ["nicolas", "ester"];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-label mb-2">TMDB</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#f5f1ea] sm:text-4xl">
            {t.searchTitle}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#a8a29a]">{t.searchSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => router.back()}
          className="btn btn-ghost self-start"
        >
          <ArrowLeft size={16} />
          {t.back}
        </button>
      </div>

      <div className="space-y-5">
        {/* Search and results */}
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d4a256]/10 text-[#d4a256]">
              <Search size={18} />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f5f1ea]">{t.searchTitle}</h2>
              <p className="text-xs text-[#8a857d]">The Movie Database</p>
            </div>
          </div>

          <form onSubmit={runSearch} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7a7670]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="field-input !pl-10"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={searching || q.trim().length < 2}
              className="btn btn-primary justify-center sm:min-w-[130px]"
            >
              {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              {searching ? t.searching : t.searchButton}
            </button>
          </form>

          {searchError ? (
            <div className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">
              {searchError}
            </div>
          ) : null}

          <div className="mt-5">
            {searching ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <div className="skeleton h-[108px] w-[72px] shrink-0 rounded-lg" />
                    <div className="flex-1 space-y-2 py-1">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-3 w-1/3" />
                      <div className="skeleton h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : results.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 max-h-[720px] overflow-auto pr-1">
                {results.map((r) => {
                  const poster = tmdbImage(r.poster_path, "w342");
                  const year = r.release_date ? r.release_date.slice(0, 4) : "—";
                  const isSelected = selected?.tmdbId === r.id;
                  const isLoading = loadingDetails === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => void selectMovieById(r.id)}
                      className={cn(
                        "group flex gap-3 rounded-xl border p-3 text-left transition-all",
                        isSelected
                          ? "border-[#d4a256]/50 bg-[#d4a256]/[0.08] ring-1 ring-[#d4a256]/30"
                          : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.14] hover:bg-white/[0.04]"
                      )}
                    >
                      <div className="relative h-[108px] w-[72px] shrink-0 overflow-hidden rounded-lg bg-[#16181d] ring-1 ring-white/[0.06]">
                        {poster ? (
                          <Image src={poster} alt={r.title} fill className="object-cover" sizes="72px" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#5f5a54]">
                            <Film size={20} />
                          </div>
                        )}
                        {isLoading ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                            <Loader2 size={18} className="animate-spin text-[#d4a256]" />
                          </div>
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1 py-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 font-display text-[15px] font-semibold leading-snug text-[#f3eee6]">
                            {r.title}
                          </p>
                          {isSelected ? (
                            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d4a256] text-[#140f07]">
                              <Check size={12} />
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-[#8f8a83]">
                          {year}
                          {r.original_title && r.original_title !== r.title ? (
                            <span className="text-[#6f6a63]"> · {r.original_title}</span>
                          ) : null}
                        </p>
                        <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[#7f7a73]">
                          {r.overview || t.noOverview}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : hasSearched ? (
              <div className="rounded-xl border border-dashed border-white/[0.1] bg-white/[0.015] px-6 py-10 text-center">
                <Film size={28} className="mx-auto mb-3 text-[#6a665f]" />
                <p className="font-display text-lg text-[#e8e2d9]">{t.noResults}</p>
                <p className="mt-1 text-sm text-[#8a857d]">{t.noResultsHint}</p>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] px-6 py-10 text-center">
                <Clapperboard size={28} className="mx-auto mb-3 text-[#6a665f]" />
                <p className="text-sm text-[#8a857d]">{t.searchSubtitle}</p>
              </div>
            )}
          </div>
        </section>

        <Modal
          open={modalOpen && selected !== null}
          onClose={() => {
            if (!saving) setModalOpen(false);
          }}
          title={selected?.title ?? t.selected}
          description={
            selected
              ? [selected.releaseDate?.slice(0, 4), selected.runtime ? `${selected.runtime} min` : null]
                  .filter(Boolean)
                  .join(" · ")
              : undefined
          }
          size="lg"
          className="max-w-3xl"
        >
        <div className="space-y-5">
          {selected ? (
              <div className="flex gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <div className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl bg-[#16181d] ring-1 ring-white/[0.08]">
                    {selected.posterUrl ? (
                      <Image src={selected.posterUrl} alt={selected.title} fill className="object-cover" sizes="112px" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#5f5a54]">
                        <Film size={24} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    {selected.originalTitle && selected.originalTitle !== selected.title ? (
                      <p className="text-sm italic text-[#9a958d]">{selected.originalTitle}</p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#a8a29a]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} className="text-[#d4a256]" />
                        {selected.releaseDate?.slice(0, 4) || "—"}
                      </span>
                      {selected.runtime ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} className="text-[#8a857d]" />
                          {selected.runtime} min
                        </span>
                      ) : null}
                      {selected.voteAverage ? (
                        <span className="inline-flex items-center gap-1 text-[#d4a256]">
                          <Star size={12} className="fill-current" />
                          {selected.voteAverage.toFixed(1)} TMDB
                        </span>
                      ) : null}
                    </div>
                    {selected.genres.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {selected.genres.slice(0, 4).map((g) => (
                          <span key={g} className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-[#cfc9bf]">
                            {g}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-[#8f8a83]">
                      {selected.overview || t.noOverview}
                    </p>
                  </div>
                </div>
          ) : null}

          {/* Profiles form */}
          <div className="card p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="section-label mb-1">{t.profiles}</p>
                <h3 className="font-display text-lg font-semibold text-[#f5f1ea]">Nicolas & Ester</h3>
                <p className="mt-1 text-xs text-[#8a857d]">{watchedTogether ? t.togetherHint : t.profilesHint}</p>
              </div>
              <SlidersHorizontal size={18} className="mt-1 text-[#7a7670]" />
            </div>

            <button
              type="button"
              onClick={toggleWatchedTogether}
              aria-pressed={watchedTogether}
              className={cn(
                "mb-4 flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a256]/50",
                watchedTogether
                  ? "border-[#d4a256]/35 bg-[#d4a256]/[0.08]"
                  : "border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.045]"
              )}
            >
              <span className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                watchedTogether ? "border-[#d4a256]/30 bg-[#d4a256]/15 text-[#e8c776]" : "border-white/10 bg-white/[0.03] text-[#8a857d]"
              )}>
                <Users size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-[#f5f1ea]">{t.together}</span>
                {!watchedTogether ? <span className="block text-xs text-[#8a857d]">{t.togetherHint}</span> : null}
              </span>
              <span className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
                watchedTogether ? "border-[#d4a256]/40 bg-[#d4a256]/40" : "border-white/10 bg-white/10"
              )} aria-hidden="true">
                <span className={cn(
                  "inline-block h-4 w-4 rounded-full bg-white shadow transition-transform",
                  watchedTogether ? "translate-x-6" : "translate-x-1"
                )} />
              </span>
            </button>

            <div className="space-y-4">
              {profileSlugs.map((slug) => {
                const entry = draft[slug];
                const meta = watchedTogether
                  ? { label: "Nicolas & Ester", accent: "#d4a256", soft: "rgba(212,162,86,0.12)", border: "rgba(212,162,86,0.28)" }
                  : slug === "nicolas"
                  ? { label: "Nicolas", accent: "#7eb8da", soft: "rgba(126,184,218,0.12)", border: "rgba(126,184,218,0.28)" }
                  : { label: "Ester", accent: "#e6a3b8", soft: "rgba(230,163,184,0.10)", border: "rgba(230,163,184,0.28)" };
                return (
                  <div
                    key={slug}
                    className={cn(
                      "rounded-2xl border p-4 transition-colors",
                      entry.enabled ? "bg-white/[0.025]" : "bg-transparent border-dashed opacity-75"
                    )}
                    style={{ borderColor: entry.enabled ? meta.border : "rgba(255,255,255,0.08)" }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-3 cursor-pointer">
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-semibold"
                          style={{ backgroundColor: meta.soft, color: meta.accent, boxShadow: `inset 0 0 0 1px ${meta.border}` }}
                        >
                          {meta.label[0]}
                        </span>
                        <span>
                          <span className="block font-display text-base font-semibold text-[#f1ece3]">{meta.label}</span>
                          <span className="block text-[11px] text-[#8a857d]">{watchedTogether ? t.together : t.enableProfile}</span>
                        </span>
                      </label>
                      {!watchedTogether ? <button
                        type="button"
                        role="switch"
                        aria-checked={entry.enabled}
                        onClick={() => updateProfile(slug, { enabled: !entry.enabled })}
                        className={cn(
                          "relative inline-flex h-7 w-12 items-center rounded-full border transition-colors",
                          entry.enabled ? "border-transparent" : "border-white/10 bg-white/[0.05]"
                        )}
                        style={{ backgroundColor: entry.enabled ? meta.accent : undefined }}
                      >
                        <span
                          className={cn(
                            "inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform",
                            entry.enabled ? "translate-x-6" : "translate-x-1"
                          )}
                        />
                      </button>
                      : null}
                    </div>

                    {entry.enabled ? (
                      <div className="mt-4 space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a857d]">{t.status}</p>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => updateProfile(slug, { status: "WATCHED" })}
                                className={cn(
                                  "inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                                  entry.status === "WATCHED"
                                    ? "border-[#d4a256]/35 bg-[#d4a256]/12 text-[#f3d9a6]"
                                    : "border-white/[0.08] bg-white/[0.02] text-[#b8b2a9] hover:bg-white/[0.05]"
                                )}
                              >
                                <Eye size={15} />
                                {t.watched}
                              </button>
                              <button
                                type="button"
                                onClick={() => updateProfile(slug, { status: "WATCHLIST" })}
                                disabled={watchedTogether}
                                className={cn(
                                  "inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                                  watchedTogether && "cursor-not-allowed opacity-40",
                                  entry.status === "WATCHLIST"
                                    ? "border-[#7eb8da]/35 bg-[#7eb8da]/10 text-[#cfe6f5]"
                                    : "border-white/[0.08] bg-white/[0.02] text-[#b8b2a9] hover:bg-white/[0.05]"
                                )}
                              >
                                <BookmarkPlus size={15} />
                                {t.watchlist}
                              </button>
                            </div>
                          </div>

                          <label className="block">
                            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a857d]">
                              {t.watchedDate}
                            </span>
                            <input
                              type="date"
                              value={entry.watchedDate}
                              onChange={(e) => updateProfile(slug, { watchedDate: e.target.value })}
                              disabled={entry.status !== "WATCHED"}
                              className="field-input !py-2.5 disabled:opacity-40"
                            />
                          </label>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a857d]">{t.rating}</p>
                            <span className="text-xs tabular-nums text-[#d4a256]">
                              {entry.rating === null ? "—" : entry.rating.toFixed(1)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <RatingStars
                              value={entry.rating}
                              onChange={(v) => updateProfile(slug, { rating: v })}
                              size="md"
                            />
                            <button
                              type="button"
                              onClick={() => updateProfile(slug, { rating: null })}
                              className="text-xs text-[#8a857d] underline decoration-white/15 underline-offset-4 hover:text-[#d8d3ca]"
                            >
                              Limpar
                            </button>
                          </div>
                        </div>

                        <label className="block">
                          <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a857d]">{t.review}</span>
                          <textarea
                            value={entry.reviewShort}
                            onChange={(e) => updateProfile(slug, { reviewShort: e.target.value })}
                            placeholder={t.reviewPlaceholder}
                            maxLength={280}
                            rows={3}
                            className="field-input min-h-[96px] resize-y !py-3 leading-relaxed"
                          />
                          <span className="mt-1 block text-right text-[10px] tabular-nums text-[#6f6a63]">
                            {entry.reviewShort.length}/280
                          </span>
                        </label>

                        <label className="inline-flex cursor-pointer">
                          <input
                            type="checkbox"
                            checked={entry.isFavorite}
                            onChange={(e) => {
                              updateProfile(slug, { isFavorite: e.target.checked });
                              playUiSound("favorite");
                            }}
                            disabled={entry.status !== "WATCHED"}
                            className="peer sr-only"
                          />
                          <span
                            className={cn(
                              "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm transition-colors",
                              "peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-[#d4a256]/70",
                              entry.isFavorite
                                ? "border-[#e6a3b8]/35 bg-[#e6a3b8]/10 text-[#f1c1d0]"
                                : "border-white/[0.08] bg-white/[0.025] text-[#a8a29a] hover:border-white/[0.14] hover:bg-white/[0.05]",
                              entry.status !== "WATCHED" && "cursor-not-allowed opacity-40"
                            )}
                          >
                            <Heart
                              size={16}
                              className={entry.isFavorite ? "fill-current" : ""}
                              aria-hidden="true"
                            />
                            {t.favorite}
                          </span>
                        </label>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tags */}
          <div className="card p-5">
            <div className="mb-3">
              <p className="section-label mb-1">{t.tags}</p>
              <p className="text-xs text-[#8a857d]">Organize o filme com marcadores (opcional).</p>
            </div>
            <div className="flex gap-2">
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder={t.tagsPlaceholder}
                className="field-input"
                list="tag-suggestions"
              />
              <datalist id="tag-suggestions">
                {availableTags.map((tag) => (
                  <option key={tag.id} value={tag.name} />
                ))}
              </datalist>
              <button type="button" onClick={() => addTag()} className="btn btn-secondary !px-4">
                <Plus size={15} />
                <span className="hidden sm:inline">{t.addTag}</span>
              </button>
            </div>

            {suggestedTags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {suggestedTags.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => addTag(name)}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-[#bdb7ad] hover:border-[#d4a256]/25 hover:bg-[#d4a256]/[0.06] hover:text-[#ecd7a8]"
                  >
                    + {name}
                  </button>
                ))}
              </div>
            ) : null}

            {draft.tags.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {draft.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a256]/20 bg-[#d4a256]/[0.08] px-3 py-1 text-xs text-[#ecd7a8]"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="text-[#d4a256]/70 hover:text-[#f5e6bf]"
                      aria-label={`Remover ${tag}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          {saveError ? (
            <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">
              {saveError}
            </div>
          ) : null}
          {success ? (
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-3 text-sm text-emerald-200">
              {t.saveSuccess}
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setModalOpen(false)} disabled={saving} className="btn btn-ghost justify-center">
              {t.change}
            </button>
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={!canSave || saving}
              className="btn btn-primary justify-center gap-2 sm:min-w-[180px]"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {saving ? t.saving : t.save}
            </button>
          </div>
        </div>
        </Modal>
      </div>
    </div>
  );
}
