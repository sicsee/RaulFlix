import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Film, Clock, Star, Heart, Plus, Sparkles, Play } from "lucide-react";
import { getI18n } from "@/lib/locale";
import { getDashboardStats } from "@/server/stats";
import { listMovies } from "@/server/movies";
import { MovieCard } from "@/components/movie-card";
import { DiscoverStrip } from "@/components/discover-strip";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/tmdb-image";
import { formatRating } from "@/lib/utils";

export const dynamic = "force-dynamic";

function formatMinutes(min: number) {
  if (!min || min <= 0) return "0h";
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h <= 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function StatCard({
  icon,
  label,
  value,
  hint,
  accent = "rgba(230,177,92,0.22)",
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
}) {
  return (
    <div className="card relative overflow-hidden p-5">
      <div
        className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl"
        style={{ background: accent }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">{label}</p>
          <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">{value}</p>
          {hint ? <p className="mt-1 text-xs text-white/45">{hint}</p> : null}
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-[#f3d6a5]"
          style={{ background: "rgba(255,255,255,0.04)" }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const [{ t, locale }, s, watchlist, recent, favN, favE] = await Promise.all([
    getI18n(),
    getDashboardStats(),
    listMovies({ status: "WATCHLIST", sort: "recent", limit: 6, pageSize: 6 }),
    listMovies({ status: "WATCHED", sort: "recent", limit: 20, pageSize: 20 }),
    listMovies({ favoritedBy: "nicolas", sort: "rating_desc", limit: 12, pageSize: 12 }),
    listMovies({ favoritedBy: "ester", sort: "rating_desc", limit: 12, pageSize: 12 }),
  ]);

  const d = t;
  const isPt = locale === "pt";

  // Merge favorites from both profiles, dedupe by id, preserve order
  const favMap = new Map<string, (typeof favN.items)[number]>();
  for (const m of [...favN.items, ...favE.items]) favMap.set(m.id, m);
  const favorites = { items: Array.from(favMap.values()).slice(0, 12) };

  const spotlight = recent.items[0] ?? watchlist.items[0] ?? favorites.items[0] ?? null;

  const heroBackdrop = tmdbBackdropUrl(spotlight?.backdropPath, "w1280");
  const spotlightPoster = tmdbPosterUrl(spotlight?.posterPath, "w500");

  const nicolasAvg = s.nicolas?.avgRating != null ? Number(s.nicolas.avgRating) : null;
  const esterAvg = s.ester?.avgRating != null ? Number(s.ester.avgRating) : null;
  const nicolasWatched = s.nicolas?.watchedCount ?? 0;
  const esterWatched = s.ester?.watchedCount ?? 0;
  const coupleAvg = s.avgRatingAll;
  const totalHours = Math.floor((s.totalWatchMin ?? 0) / 60);

  const greeting = d.dashboard.greeting;
  const subtitle = d.dashboard.subtitle;

  return (
    <div className="space-y-10 pb-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#120d10]">
        <div className="absolute inset-0">
          {heroBackdrop ? (
            <Image
              src={heroBackdrop}
              alt={spotlight?.title ?? "Backdrop"}
              fill
              priority
              className="object-cover opacity-35"
              sizes="100vw"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_top,_rgba(230,177,92,0.28),_transparent_55%),radial-gradient(ellipse_at_80%_20%,_rgba(242,166,196,0.18),_transparent_45%),linear-gradient(180deg,#1a1216,#0f0b0d)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f0b0d] via-[#0f0b0d]/78 to-[#0f0b0d]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f0b0d] via-transparent to-[#0f0b0d]/30" />
        </div>

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-end lg:p-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#e6b15c]/25 bg-[#e6b15c]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f3d6a5]">
              <Sparkles size={12} />
              RaulFlix
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {greeting}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">{subtitle}</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/movies/add"
                className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
              >
                <Plus size={16} />
                {d.nav.add}
              </Link>
              <Link
                href="/movies"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white/90 backdrop-blur transition hover:bg-white/10"
              >
                {d.dashboard.seeAll}
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/65">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e6b15c]" />
                <span className="font-semibold text-white/90">{s.totalMovies}</span>{" "}
                {isPt ? "filmes no catálogo" : "movies in catalog"}
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f2a6c4]" />
                <span className="font-semibold text-white/90">{s.watchlistCount}</span>{" "}
                {isPt ? "na watchlist" : "on watchlist"}
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#a7f3d0]" />
                <span className="font-semibold text-white/90">{formatMinutes(s.totalWatchMin ?? 0)}</span>{" "}
                {isPt ? "assistidos juntos" : "watched together"}
              </span>
            </div>
          </div>

          <div className="hidden lg:block">
            {spotlight ? (
              <Link
                href={`/movies/${spotlight.id}`}
                className="group ml-auto block w-full max-w-[280px] overflow-hidden rounded-2xl border border-white/10 bg-black/30 shadow-2xl shadow-black/40 backdrop-blur"
              >
                <div className="relative aspect-[2/3] w-full">
                  {spotlightPoster ? (
                    <Image
                      src={spotlightPoster}
                      alt={spotlight.title}
                      fill
                      className="object-cover transition duration-500 group-hover:scale-[1.03]"
                      sizes="280px"
                      priority
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-white/5 text-white/30">
                      <Film size={40} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f3d6a5]/90">
                      {isPt ? "Em destaque" : "Spotlight"}
                    </p>
                    <p className="mt-1 font-display text-xl font-semibold leading-tight text-white line-clamp-2">
                      {spotlight.title}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-white/55 transition group-hover:text-[#e6b15c]">
                      <Play size={10} className="fill-current" />
                      {isPt ? "Ver detalhes" : "View details"}
                    </span>
                  </div>
                </div>
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Film size={18} />}
          label={isPt ? "Filmes" : "Movies"}
          value={s.totalMovies}
          hint={isPt ? "no catálogo" : "in the catalog"}
          accent="rgba(230,177,92,0.22)"
        />
        <StatCard
          icon={<Clock size={18} />}
          label={isPt ? "Horas juntos" : "Hours together"}
          value={`${totalHours}h`}
          hint={formatMinutes(s.totalWatchMin ?? 0)}
          accent="rgba(242,166,196,0.18)"
        />
        <StatCard
          icon={<Star size={18} />}
          label={isPt ? "Média do casal" : "Couple average"}
          value={coupleAvg != null ? formatRating(Number(coupleAvg)) : "—"}
          hint={isPt ? "nota média geral" : "overall average rating"}
          accent="rgba(167,243,208,0.14)"
        />
        <StatCard
          icon={<Heart size={18} />}
          label={isPt ? "Favoritos" : "Favorites"}
          value={s.favoritesCount}
          hint={isPt ? "marcados com carinho" : "marked with love"}
          accent="rgba(251,113,133,0.18)"
        />
      </section>

      {/* Per-profile summary */}
      <section className="grid gap-4 md:grid-cols-2">
        <ProfileMiniCard
          name="Nicolas"
          color="#e6b15c"
          avg={nicolasAvg}
          watched={nicolasWatched}
          watchedLabel={isPt ? "assistidos" : "watched"}
          avgLabel={isPt ? "média" : "avg"}
          href="/movies?profile=nicolas"
        />
        <ProfileMiniCard
          name="Ester"
          color="#f2a6c4"
          avg={esterAvg}
          watched={esterWatched}
          watchedLabel={isPt ? "assistidos" : "watched"}
          avgLabel={isPt ? "média" : "avg"}
          href="/movies?profile=ester"
        />
      </section>

      {/* Discover */}
      <DiscoverStrip locale={locale} sourceTmdbId={spotlight?.tmdbId} />

      {/* Watchlist */}
      <Section
        title={d.nav.watchlist}
        subtitle={isPt ? "O que a gente quer ver em seguida." : "What we want to watch next."}
        href="/movies?status=WATCHLIST"
        actionLabel={d.dashboard.seeAll}
      >
        {watchlist.items.length === 0 ? (
          <EmptyState
            title={d.dashboard.emptyWatchlistTitle}
            description={d.dashboard.emptyWatchlistDesc}
            action={
              <Link href="/movies/add" className="btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold">
                <Plus size={14} />
                {d.nav.add}
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {watchlist.items.map((m) => (
              <MovieCard key={m.id} movie={m} locale={locale} />
            ))}
          </div>
        )}
      </Section>

      {/* Recent watched */}
      <Section
        title={d.dashboard.recentlyWatched}
        subtitle={isPt ? "Últimos filmes que vocês registraram." : "The latest movies you logged."}
        href="/movies?status=WATCHED&sort=recent"
        actionLabel={d.dashboard.seeAll}
      >
        {recent.items.length === 0 ? (
          <EmptyState
            title={isPt ? "Nenhum filme assistido ainda" : "No watched movies yet"}
            description={d.dashboard.noMoviesDesc}
            action={
              <Link href="/movies/add" className="btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold">
                <Plus size={14} />
                {d.nav.add}
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {recent.items.slice(0, 6).map((m) => (
              <MovieCard key={m.id} movie={m} locale={locale} />
            ))}
          </div>
        )}
      </Section>

      {/* Favorites */}
      <Section
        title={isPt ? "Favoritos" : "Favorites"}
        subtitle={isPt ? "Aqueles que moram no coração." : "The ones that live in your hearts."}
        href="/movies?sort=rating_desc"
        actionLabel={d.dashboard.seeAll}
      >
        {favorites.items.length === 0 ? (
          <EmptyState
            title={isPt ? "Nenhum favorito por enquanto" : "No favorites yet"}
            description={isPt ? "Marque filmes como favorito no perfil de cada um." : "Mark movies as favorites from each profile."}
            action={
              <Link href="/movies" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white/90 hover:bg-white/10">
                {d.dashboard.seeAll}
                <ArrowRight size={14} />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {favorites.items.map((m) => (
              <MovieCard key={m.id} movie={m} locale={locale} />
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

function ProfileMiniCard({
  name,
  color,
  avg,
  watched,
  watchedLabel,
  avgLabel,
  href,
}: {
  name: string;
  color: string;
  avg: number | null;
  watched: number;
  watchedLabel: string;
  avgLabel: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="card group relative flex items-center gap-4 overflow-hidden p-5 transition hover:border-white/15"
    >
      <div
        className="pointer-events-none absolute -left-6 -top-10 h-28 w-28 rounded-full blur-2xl transition group-hover:scale-110"
        style={{ background: `${color}33` }}
      />
      <div
        className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full font-display text-lg font-semibold text-[#0f0b0d]"
        style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)` }}
      >
        {name.charAt(0)}
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="font-display text-xl font-semibold text-white">{name}</p>
        <p className="mt-0.5 text-sm text-white/55">
          <span className="text-white/80">{watched}</span> {watchedLabel}
          <span className="mx-2 text-white/25">·</span>
          <span className="text-white/80">{avg != null ? formatRating(avg) : "—"}</span> {avgLabel}
        </p>
      </div>
      <ArrowRight size={16} className="relative text-white/25 transition group-hover:translate-x-0.5 group-hover:text-white/60" />
    </Link>
  );
}

function Section({
  title,
  subtitle,
  href,
  actionLabel,
  children,
}: {
  title: string;
  subtitle: string;
  href: string;
  actionLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h2>
          <p className="mt-1 text-sm text-white/50">{subtitle}</p>
        </div>
        <Link
          href={href}
          className="group inline-flex flex-shrink-0 items-center gap-1.5 text-sm font-medium text-[#e6b15c] transition hover:text-[#f3d6a5]"
        >
          {actionLabel}
          <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
        </Link>
      </div>
      {children}
    </section>
  );
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-white/40">
        <Film size={26} />
      </div>
      <p className="font-display text-xl font-semibold text-white/90">{title}</p>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/50">{description}</p>
      <div className="mt-5">{action}</div>
    </div>
  );
}
