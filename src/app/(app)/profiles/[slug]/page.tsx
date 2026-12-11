import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Heart, Star, Trophy, Film, ArrowLeftRight, Sparkles, Clock } from "lucide-react";
import { getProfileBySlug } from "@/server/profiles";
import { getTop10BySlug } from "@/server/top10";
import { listMovies } from "@/server/movies";
import { getI18n } from "@/lib/locale";
import { Button } from "@/components/ui/button";
import { MovieCard } from "@/components/movie-card";
import { ProfileTop10 } from "@/components/profile-top10";
import { tmdbPosterUrl } from "@/lib/tmdb-image";

export const revalidate = 30;

function formatMinutes(total: number) {
  if (!total) return "—";
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h <= 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getProfileBySlug(slug);
  if (!profile) notFound();

  const { locale, dict } = await getI18n();
  const p = dict.profile;
  const accent = profile.themeColor || "var(--accent)";
  const isPt = locale === "pt";
  if (profile.slug !== "nicolas" && profile.slug !== "ester") notFound();
  const profileSlug = profile.slug;

  const [top10, ratings, favorites, allMovies] = await Promise.all([
    getTop10BySlug(slug),
    listMovies({ profile: profileSlug, status: "WATCHED", sort: "rating_desc", pageSize: 100 }),
    listMovies({ favoritedBy: profileSlug, sort: "recent", pageSize: 12 }),
    listMovies({ sort: "title_asc", pageSize: 500 }),
  ]);

  const top10Items = top10?.items ?? [];
  const ratedItems = ratings.items.filter((movie) => movie.entries.some((entry) => entry.profileSlug === profileSlug && entry.rating != null));
  const totalWatchMin = ratedItems.reduce((acc, movie) => acc + (movie.runtime ?? 0), 0);

  const otherSlug = profile.slug === "nicolas" ? "ester" : "nicolas";
  const otherName = otherSlug === "nicolas" ? "Nicolas" : "Ester";
  const otherRatings = await listMovies({
    profile: otherSlug,
    status: "WATCHED",
    sort: "rating_desc",
    pageSize: 100,
  });
  const myRatedIds = new Set(ratedItems.map((m) => m.id));
  const shared = otherRatings.items.filter((m) => myRatedIds.has(m.id));

  const myRatings = ratedItems.flatMap((movie) => {
    const rating = movie.entries.find((entry) => entry.profileSlug === profileSlug)?.rating;
    return rating == null ? [] : [rating];
  });
  const avgMine = myRatings.length > 0 ? myRatings.reduce((sum, rating) => sum + rating, 0) / myRatings.length : null;

  const stats = [
    {
      icon: Star,
      label: p.avgRating,
      value: avgMine != null ? avgMine.toFixed(1) : "—",
      hint: isPt ? "nota pessoal" : "personal rating",
    },
    {
      icon: Heart,
      label: p.favorites,
      value: String(favorites.total),
      hint: isPt ? "marcados como favoritos" : "marked as favorites",
    },
    {
      icon: ArrowLeftRight,
      label: isPt ? "Em comum" : "In common",
      value: String(shared.length),
      hint: `${isPt ? "com" : "with"} ${otherName}`,
    },
    {
      icon: Clock,
      label: isPt ? "Tempo assistido" : "Watch time",
      value: formatMinutes(totalWatchMin),
      hint: isPt ? "somando os filmes avaliados" : "across rated movies",
    },
  ];

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full blur-3xl opacity-30"
          style={{ backgroundColor: accent }}
        />
        <div
          className="pointer-events-none absolute -bottom-10 left-1/4 h-48 w-48 rounded-full blur-3xl opacity-10"
          style={{ backgroundColor: accent }}
        />

        <div className="relative flex flex-col gap-6 p-5 sm:p-8 md:flex-row md:items-center md:gap-8">
          <div className="relative shrink-0">
            <div
              className="flex h-24 w-24 items-center justify-center rounded-full text-2xl font-bold text-white shadow-[0_8px_32px_rgba(0,0,0,0.4)] ring-4 ring-black/40 sm:h-28 sm:w-28 sm:text-3xl"
              style={{ backgroundColor: accent, boxShadow: `0 8px 40px ${accent}40` }}
            >
              {getInitials(profile.displayName)}
            </div>
            <span
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#121212] ring-2 ring-[#121212]"
              aria-hidden="true"
            >
              <Sparkles className="h-4 w-4" style={{ color: accent }} />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
              {isPt ? "Perfil" : "Profile"}
            </p>
            <h1 className="font-display mt-2 text-4xl font-semibold tracking-[-0.02em] text-[var(--foreground)] sm:text-5xl">
              {profile.displayName}
            </h1>
            <p className="mt-2 text-sm text-white/45">@{profile.slug}</p>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/70">
                <Film className="h-3.5 w-3.5" style={{ color: accent }} />
                {ratings.total} {isPt ? "avaliados" : "rated"}
              </span>
              {avgMine != null && (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/70">
                  <Star className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]" />
                  {avgMine.toFixed(1)} {isPt ? "de média" : "avg"}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col">
            <Link href={`/movies?profile=${profile.slug}`}>
              <Button className="w-full" style={{ backgroundColor: accent, color: "#0B0B0B" }}>
                {p.watched}
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-[var(--border)] bg-[var(--border)] md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-[#121212] px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex items-center gap-2 text-white/35">
                <s.icon className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">{s.label}</span>
              </div>
              <p className="font-display mt-2 text-2xl font-semibold text-[var(--foreground)] sm:text-3xl">{s.value}</p>
              <p className="mt-1 text-[11px] text-white/35">{s.hint}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Top 10 */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${accent}18`, color: accent }}
            >
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35">{p.top10}</p>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-[var(--foreground)]">
                {p.top10Title}
              </h2>
              <p className="mt-1 text-sm text-white/50">{p.top10Subtitle}</p>
            </div>
          </div>
          <span className="self-start rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs tabular-nums text-white/60">
            {top10Items.length}/10
          </span>
        </div>

        <ProfileTop10
          slug={profileSlug}
          initial={top10Items.map((it) => ({
            rank: it.rank,
            id: it.movie.id,
            title: it.movie.title,
            originalTitle: it.movie.originalTitle,
            posterUrl: tmdbPosterUrl(it.movie.posterPath, "w185"),
            releaseYear: it.movie.releaseYear,
          }))}
          candidates={allMovies.items
            .filter((m) => m.entries.some((entry) => entry.profileSlug === profileSlug && entry.rating != null) && !top10Items.some((it) => it.movie.id === m.id))
            .map((m) => ({
              id: m.id,
              title: m.title,
              originalTitle: m.originalTitle,
              posterUrl: tmdbPosterUrl(m.posterPath, "w185"),
              releaseYear: m.releaseYear,
            }))}
          labels={{
            title: p.top10Title,
            empty: p.top10Empty,
            add: p.addToTop10Action,
            save: p.saveTop10,
            saving: p.savingTop10,
            searchPlaceholder: p.top10SearchPlaceholder,
            noResults: isPt ? "Nenhum filme encontrado." : "No movies found.",
            remove: p.removeFromTop10,
            dragHint: p.top10DragHint,
            limitReached: p.top10Limit,
          }}
        />
      </section>

      {/* Rated movies */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35">{p.reviews}</p>
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-[-0.01em] text-[var(--foreground)]">
              {p.topMovies}
            </h2>
          </div>
          <Link href={`/movies?profile=${profile.slug}`} className="text-sm font-medium text-[var(--accent)] transition hover:text-[#D4A35A]">
            {isPt ? "Ver todos" : "See all"}
          </Link>
        </div>
        {ratedItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-12 text-center">
            <p className="font-display text-lg font-semibold text-white/85">{p.emptyReviews}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {ratedItems.slice(0, 6).map((movie) => (
              <MovieCard key={movie.id} movie={movie} locale={locale} />
            ))}
          </div>
        )}
      </section>

      {/* Favorites */}
      <section className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${accent}18`, color: accent }}>
            <Heart className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35">{p.favorites}</p>
            <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-[var(--foreground)]">
              {p.favorites}
            </h2>
          </div>
        </div>

        {favorites.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-14 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: `${accent}14`, color: accent }}>
              <Heart className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-display text-lg font-semibold text-white/85">{p.favorites}</p>
            <p className="mt-2 max-w-xs text-sm text-white/45">{isPt ? "Marque filmes como favoritos para vê-los aqui." : "Mark movies as favorites to see them here."}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {favorites.items.map((movie) => (
              <MovieCard key={movie.id} movie={movie} locale={locale} />
            ))}
          </div>
        )}
      </section>

      {/* Shared picks */}
      <section className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${accent}18`, color: accent }}>
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35">
              {isPt ? "Em comum" : "In common"}
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-[var(--foreground)]">
              {isPt ? `Vocês dois avaliaram` : `Both of you rated`}
            </h2>
          </div>
        </div>
        {shared.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-10 text-center text-sm text-white/50">
            {isPt ? "Quando os dois avaliarem os mesmos filmes, eles aparecem aqui." : "When both of you rate the same movies, they show up here."}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {shared.slice(0, 6).map((movie) => (
              <MovieCard key={movie.id} movie={movie} locale={locale} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
