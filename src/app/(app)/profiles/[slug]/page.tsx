import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Heart, Star, Trophy, Film, ArrowLeftRight, Clock, Tv } from "lucide-react";
import { getProfileAssetFlags, getProfileBySlug } from "@/server/profiles";
import { getTop10BySlug } from "@/server/top10";
import { listMovies } from "@/server/movies";
import { getI18n } from "@/lib/locale";
import { ProfileHeader } from "@/components/profile-header";
import { MovieCard } from "@/components/movie-card";
import { ProfileTop10 } from "@/components/profile-top10";
import { tmdbPosterUrl } from "@/lib/tmdb-image";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

function formatMinutes(total: number) {
  if (!total) return "—";
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h <= 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getProfileBySlug(slug);
  if (!profile) notFound();
  const imageFlags = (await getProfileAssetFlags(slug)).get(slug);

  const { locale, dict } = await getI18n();
  const session = await getCurrentSession();
  const canEdit = session?.role === "admin" || session?.profile === profile.slug;
  const p = dict.profile;
  const accent = profile.themeColor || "var(--accent)";
  const isPt = locale === "pt";
  if (profile.slug !== "nicolas" && profile.slug !== "ester") notFound();
  const profileSlug = profile.slug;

  const [top10, seriesTop10, allSeries, ratings, favorites, allMovies] = await Promise.all([
    getTop10BySlug(slug),
    prisma.seriesTop10Item.findMany({ where: { profile: { slug } }, include: { series: true }, orderBy: { rank: "asc" } }),
    prisma.tvSeries.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, posterPath: true, firstAirDate: true } }),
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
      {/* Profile header */}
      <ProfileHeader
        slug={profileSlug}
        displayName={profile.displayName}
        bio={profile.bio}
        avatarColor={accent}
        avatarUrl={profile.avatarUrl}
        avatarPreviewUrl={imageFlags?.hasAvatar ? `/api/profiles/${slug}/image?asset=avatar&v=${profile.updatedAt.getTime()}` : profile.avatarUrl}
        canEdit={canEdit}
        locale={locale}
      />

      {/* Profile stats */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="panel min-h-[116px] p-3 sm:min-h-0 sm:p-5">
            <div className="flex items-center gap-2 text-white/45">
              <s.icon className="h-4 w-4" style={{ color: accent }} aria-hidden="true" />
              <span className="line-clamp-2 break-words text-[9px] font-semibold uppercase leading-snug tracking-[0.1em] sm:text-[10px] sm:tracking-[0.16em]">{s.label}</span>
            </div>
            <p className="font-display mt-2 break-words text-xl font-semibold text-[var(--foreground)] sm:mt-3 sm:text-3xl">{s.value}</p>
            <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-white/40 sm:text-[11px]">{s.hint}</p>
          </div>
        ))}
      </section>

      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#D4A24C]/20 bg-[#D4A24C]/[0.08] text-[#D4A24C]"><Tv size={18}/></span><div><p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35">RaulFlix</p><h2 className="font-display mt-1 text-2xl font-semibold text-[var(--foreground)]">Top 10 de séries</h2></div></div><span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs tabular-nums text-white/60">{seriesTop10.length}/10</span></div>
        <ProfileTop10 slug={profileSlug} canEdit={canEdit} mediaType="series" initial={seriesTop10.map(({ series }) => ({ id: series.id, title: series.name, releaseYear: series.firstAirDate?.getFullYear() ?? null, posterUrl: tmdbPosterUrl(series.posterPath, "w342") }))} candidates={allSeries.map((series) => ({ id: series.id, title: series.name, releaseYear: series.firstAirDate?.getFullYear() ?? null, posterUrl: tmdbPosterUrl(series.posterPath, "w342") }))} labels={{ title: "Top 10 de séries", empty: isPt ? "Adicione séries ao seu Top 10." : "Add series to your Top 10.", add: isPt ? "Adicionar série" : "Add series", save: isPt ? "Salvar Top 10" : "Save Top 10", saving: isPt ? "Salvando..." : "Saving...", searchPlaceholder: isPt ? "Buscar séries..." : "Search series...", noResults: isPt ? "Nenhuma série encontrada." : "No series found.", remove: isPt ? "Remover do Top 10" : "Remove from Top 10", dragHint: isPt ? "Arraste para ordenar do 1 ao 10." : "Drag to rank from 1 to 10.", readOnly: isPt ? "Visualização somente leitura." : "Read-only view.", limitReached: isPt ? "Limite de 10 séries atingido." : "10 series limit reached.", saved: isPt ? "Top 10 de séries salvo." : "Series Top 10 saved.", saveFailed: isPt ? "Não foi possível salvar o Top 10 de séries." : "Could not save series Top 10."}} />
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
          canEdit={canEdit}
          initial={top10Items.map((it) => ({
            rank: it.rank,
            id: it.movie.id,
            title: it.movie.title,
            originalTitle: it.movie.originalTitle,
            posterUrl: tmdbPosterUrl(it.movie.posterPath, "w342"),
            releaseYear: it.movie.releaseYear,
          }))}
          candidates={allMovies.items
            .filter((m) => m.entries.some((entry) => entry.profileSlug === profileSlug && entry.rating != null) && !top10Items.some((it) => it.movie.id === m.id))
            .map((m) => ({
              id: m.id,
              title: m.title,
              originalTitle: m.originalTitle,
              posterUrl: tmdbPosterUrl(m.posterPath, "w342"),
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
            readOnly: isPt ? "Visualização somente leitura." : "Read-only view.",
            limitReached: p.top10Limit,
            saved: isPt ? "Top 10 salvo." : "Top 10 saved.",
            saveFailed: isPt ? "Não foi possível salvar o Top 10." : "Could not save the Top 10.",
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


