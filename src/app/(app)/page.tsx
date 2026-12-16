import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Film, Clock, Star, Heart, Plus, Sparkles } from "lucide-react";
import { getI18n } from "@/lib/locale";
import { getDashboardStats } from "@/server/stats";
import { listMovies } from "@/server/movies";
import { MovieCard } from "@/components/movie-card";
import { DiscoverStrip } from "@/components/discover-strip";
import { ProfileAvatar } from "@/components/profile-avatar";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/tmdb-image";
import { formatRating } from "@/lib/utils";
import { getDashboardProfiles } from "@/server/profiles";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";

export const metadata = { title: "Home" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getCurrentSession();
  const [{ locale, dict: d }, stats, recentResult, watchlistResult, topRatedResult, profiles, seriesResult, seriesWatchlist] = await Promise.all([
    getI18n(),
    getDashboardStats(),
    listMovies({ status: "WATCHED", sort: "recent", limit: 5 }),
    listMovies({ status: "WATCHLIST", sort: "recent", limit: 10 }),
    listMovies({ watchedByBoth: true, status: "WATCHED", sort: "rating_desc", limit: 10 }),
    getDashboardProfiles(),
    prisma.tvSeries.findMany({ where: { entries: { some: { status: "WATCHED" } } }, take: 4, orderBy: { updatedAt: "desc" }, select: { id: true, name: true, posterPath: true, firstAirDate: true } }),
    prisma.tvSeries.findMany({ where: { entries: { some: { status: "WATCHLIST", profile: { slug: session?.profile ?? "nicolas" } } } }, take: 4, orderBy: { updatedAt: "desc" }, select: { id: true, name: true, posterPath: true, firstAirDate: true } }),
  ]);
  const isPt = locale === "pt";

  const featured = recentResult.items[0] ?? topRatedResult.items[0] ?? null;
  const recent = recentResult.items.slice(0, 5);
  const watchlist = watchlistResult.items.slice(0, 4);
  const topRated = topRatedResult.items.filter((m) => m.id !== featured?.id).slice(0, 8);

  const nicolasAvg = stats.nicolas?.avgRating != null ? formatRating(stats.nicolas.avgRating) : "-";
  const esterAvg = stats.ester?.avgRating != null ? formatRating(stats.ester.avgRating) : "-";
  const nicolasWatched = stats.nicolas?.watchedCount ?? 0;
  const esterWatched = stats.ester?.watchedCount ?? 0;
  const nicolasProfile = profiles.find((profile) => profile.slug === "nicolas");
  const esterProfile = profiles.find((profile) => profile.slug === "ester");

  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "America/Sao_Paulo",
    }).format(new Date()),
  );
  const greetingPeriod = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const greeting = isPt
    ? `${greetingPeriod === "morning" ? "Bom dia" : greetingPeriod === "afternoon" ? "Boa tarde" : "Boa noite"}, Nicolas & Ester`
    : `Good ${greetingPeriod}, Nicolas & Ester`;
  const subtitle = d.dashboard.greetingSub;
  const heroTitle = featured?.title ?? (isPt ? "Nossa história em filmes" : "Our story in movies");
  const heroBackdrop =
    tmdbBackdropUrl(featured?.backdropPath ?? null, "w1280") ??
    tmdbPosterUrl(featured?.posterPath ?? null, "w780") ??
    "/placeholder-backdrop.svg";

  return (
    <div className="space-y-10 pb-8 md:space-y-12">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#100F0D]">
        <div className="absolute inset-0">
          {featured ? (
            <Image
              src={heroBackdrop}
              alt={featured.title}
              fill
              priority
              className="object-cover object-center opacity-45"
              sizes="100vw"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_top,_rgba(232,184,75,0.18),_transparent_55%),linear-gradient(180deg,#1a1612_0%,#100F0D_100%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0A] via-[#0C0B0A]/78 to-[#0C0B0A]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0A] via-[#0C0B0A]/20 to-transparent" />
        </div>

        <div className="relative flex min-h-[380px] flex-col justify-end p-5 sm:min-h-[500px] sm:p-8 md:min-h-[560px] md:p-12">
          <div className="max-w-2xl">
            <p className="eyebrow mb-4 inline-flex items-center gap-2 rounded-full border border-[#e8b84b]/20 bg-[#e8b84b]/[0.06] px-3 py-1.5 text-[#e8b84b]">
              <Sparkles size={12} className="shrink-0" />
              <span className="truncate">{greeting}</span>
            </p>

            <h1 className="max-w-3xl font-display text-4xl font-semibold leading-[0.96] tracking-[-0.03em] text-[#F5F1EB] sm:text-5xl md:text-6xl lg:text-7xl">
              {heroTitle}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/72 sm:text-lg">{subtitle}</p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="/add"
                className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold sm:w-auto"
              >
                <Plus size={16} />
                {d.nav.addMovie}
              </Link>
              <Link
                href="/movies"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-white/90 backdrop-blur-sm transition hover:bg-white/[0.09] sm:w-auto"
              >
                {d.movies_page.title}
                <ArrowRight size={16} />
              </Link>
            </div>

            {featured && (
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/65">
                <span className="inline-flex items-center gap-1.5 text-[#f3d48b]">
                  <Star size={14} fill="currentColor" />
                  <span className="font-medium text-white/90">
                    {featured.coupleRating != null ? formatRating(featured.coupleRating) : "-"}
                  </span>
                </span>
                {featured.releaseYear && <span>{featured.releaseYear}</span>}
                {featured.runtime ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={14} />
                    {featured.runtime} min
                  </span>
                ) : null}
                {featured.genres?.[0]?.name ? <span className="text-white/55">{featured.genres[0].name}</span> : null}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatCard icon={<Film size={18} />} value={stats.totalMovies} label={d.dashboard.totalMovies} accent="#e8b84b" />
        <StatCard icon={<Clock size={18} />} value={stats.watchlistCount} label={d.dashboard.watchlistCount} accent="#9AA3B2" />
        <StatCard
          icon={<Star size={18} />}
          value={nicolasAvg}
          label={isPt ? "Nota média (Nicolas)" : "Avg rating (Nicolas)"}
          accent="#e6b15c"
        />
        <StatCard
          icon={<Heart size={18} />}
          value={esterAvg}
          label={isPt ? "Nota média (Ester)" : "Avg rating (Ester)"}
          accent="#f2a6c4"
        />
      </section>

      {/* RECENT */}
      <section className="space-y-5">
        <SectionHeader
          eyebrow={isPt ? "Últimos registros" : "Latest entries"}
          title={isPt ? "Adicionados recentemente" : "Recently added"}
          href="/movies?sort=recent"
          linkLabel={d.common.seeAll}
        />
        {recent.length > 0 ? (
          <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:thin] snap-x snap-mandatory md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-5">
            {recent.map((movie, index) => (
              <div key={movie.id} className="w-[42vw] min-w-[150px] max-w-[220px] shrink-0 snap-start sm:w-[30vw] md:w-auto md:min-w-0 md:max-w-none">
                <MovieCard movie={movie} locale={locale} priority={index < 2} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyInline
            icon={<Film size={22} />}
            title={isPt ? "Nenhum filme por aqui" : "No movies yet"}
            description={
              isPt
                ? "Comece adicionando o primeiro filme que vocês assistiram juntos."
                : "Start by adding the first movie you watched together."
            }
            action={
              <Link href="/add" className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
                <Plus size={15} />
                {d.nav.addMovie}
              </Link>
            }
          />
        )}
      </section>

      <section className="space-y-5">
        <SectionHeader eyebrow={isPt ? "Também estamos vendo" : "Also watching"} title={isPt ? "Séries" : "Series"} href="/movies#series" linkLabel={isPt ? "Ver séries" : "View series"} />
        {seriesResult.length ? (
          <div className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:thin] md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-5">
            {seriesResult.map((series) => (
              <div key={series.id} className="w-[42vw] min-w-[150px] max-w-[220px] shrink-0 snap-start sm:w-[30vw] md:w-auto md:min-w-0 md:max-w-none">
                <Link href={`/series/${series.id}`} className="group flex flex-col gap-2.5 rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
                  <div className="poster-card relative aspect-[2/3] w-full overflow-hidden rounded-[4px] bg-[var(--bg-elevated)]">
                    {series.posterPath ? <Image src={tmdbPosterUrl(series.posterPath, "w500")!} alt={series.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] group-hover:brightness-[1.03]" /> : null}
                  </div>
                  <div className="space-y-0.5 px-0.5">
                    <p className="line-clamp-2 font-display text-[15px] font-medium leading-[1.3] tracking-[-0.005em] text-[var(--fg)] transition-colors duration-200 group-hover:text-[var(--accent-cream)]">{series.name}</p>
                    <p className="font-mono text-[11px] tracking-[0.01em] text-[var(--fg-muted)]">{series.firstAirDate?.getFullYear() ?? "—"}</p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        ) : <Link href="/movies#series" className="panel block p-5 text-sm text-white/55 hover:text-white">{isPt ? "Adicione séries para elas aparecerem aqui." : "Add series to see them here."}</Link>}
      </section>

      {/* DISCOVER / SUGGESTIONS (TMDB) - client component, no function props */}
      <DiscoverStrip locale={locale} />

      {/* WATCHLIST */}
      <section className="space-y-5">
        <SectionHeader
          eyebrow={isPt ? "Para ver juntos" : "To watch together"}
          title={d.dashboard.watchlistCount}
          href="/watchlist"
          linkLabel={d.common.seeAll}
        />
        {watchlist.length > 0 || seriesWatchlist.length > 0 ? (
          <div className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:thin]">
            {watchlist.slice(0, 5).map((movie) => (
              <div key={movie.id} className="w-[42vw] min-w-[150px] max-w-[220px] shrink-0 snap-start sm:w-[30vw] md:w-[19vw] md:max-w-[240px]">
                <MovieCard movie={movie} locale={locale} />
              </div>
            ))}
            {seriesWatchlist.slice(0, Math.max(0, 5 - watchlist.length)).map((series) => (
              <Link key={`series-${series.id}`} href={`/series/${series.id}`} className="group flex w-[42vw] min-w-[150px] max-w-[220px] shrink-0 snap-start flex-col gap-2.5 sm:w-[30vw] md:w-[19vw] md:max-w-[240px]">
                <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[4px] bg-white/5">{series.posterPath ? <Image src={tmdbPosterUrl(series.posterPath, "w500")!} alt={series.name} fill sizes="(max-width:640px) 50vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/> : null}<span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-1 text-[10px] font-semibold text-white">{isPt ? "Série" : "Series"}</span></div>
                <div className="space-y-0.5 px-0.5"><p className="line-clamp-2 font-display text-[15px] font-medium leading-[1.3] text-white">{series.name}</p><p className="font-mono text-[11px] text-white/45">{series.firstAirDate?.getFullYear() ?? "—"}</p></div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyInline
            icon={<Clock size={22} />}
            title={isPt ? "A watchlist está vazia" : "Your watchlist is empty"}
            description={
              isPt
                ? "Quando bater vontade de ver algo, salve aqui para não esquecer."
                : "When you find something to watch, save it here so you don't forget."
            }
            action={
              <Link href="/add?status=WATCHLIST" className="btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
                <Plus size={15} />
                {isPt ? "Adicionar à watchlist" : "Add to watchlist"}
              </Link>
            }
          />
        )}
      </section>

      {/* TOP RATED */}
      {topRated.length > 0 && (
        <section className="space-y-5">
          <SectionHeader
            eyebrow={isPt ? "Favoritos do casal" : "Couple favorites"}
            title={isPt ? "Melhores notas" : "Top rated"}
            href="/movies?sort=rating_desc"
            linkLabel={d.common.seeAll}
          />
          <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:thin] snap-x snap-mandatory md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-5">
            {topRated.map((movie) => (
              <div key={movie.id} className="w-[42vw] min-w-[150px] max-w-[220px] shrink-0 snap-start sm:w-[30vw] md:w-auto md:min-w-0 md:max-w-none">
                <MovieCard movie={movie} locale={locale} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PROFILES */}
      <section className="space-y-5">
        <SectionHeader
          eyebrow={isPt ? "Nossos perfis" : "Our profiles"}
          title={`${nicolasProfile?.name ?? "Nicolas"} & ${esterProfile?.name ?? "Ester"}`}
          href="/profiles/nicolas"
          linkLabel={isPt ? "Ver perfis" : "View profiles"}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <ProfileMiniCard
            slug="nicolas"
            name={nicolasProfile?.name ?? "Nicolas"}
            bio={nicolasProfile?.bio ?? null}
            avatarUrl={nicolasProfile?.avatarUrl ?? null}
            color={nicolasProfile?.color ?? "#e6b15c"}
            avg={nicolasAvg}
            watched={nicolasWatched}
            watchedLabel={isPt ? "assistidos" : "watched"}
            avgLabel={isPt ? "média" : "avg"}
            href="/profiles/nicolas"
          />
          <ProfileMiniCard
            slug="ester"
            name={esterProfile?.name ?? "Ester"}
            bio={esterProfile?.bio ?? null}
            avatarUrl={esterProfile?.avatarUrl ?? null}
            color={esterProfile?.color ?? "#f2a6c4"}
            avg={esterAvg}
            watched={esterWatched}
            watchedLabel={isPt ? "assistidos" : "watched"}
            avgLabel={isPt ? "média" : "avg"}
            href="/profiles/ester"
          />
        </div>
      </section>
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
  accent,
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  accent: string;
}) {
  return (
    <div className="panel flex min-h-[126px] flex-col items-start gap-2.5 p-3 sm:min-h-0 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
        style={{ backgroundColor: `${accent}14`, color: accent, boxShadow: `inset 0 0 0 1px ${accent}22` }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="font-display text-xl font-semibold tracking-tight text-[#F5F1EB] sm:text-2xl">{value}</p>
        <p className="line-clamp-2 break-words text-[9px] font-medium uppercase leading-snug tracking-[0.1em] text-[#8A827A] sm:text-[11px] sm:tracking-[0.14em]">{label}</p>
      </div>
    </div>
  );
}

function SectionHeader({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow text-[#8A827A]">{eyebrow}</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F5F1EB] sm:text-3xl">
          {title}
        </h2>
      </div>
      <Link
        href={href}
        className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#A8A096] transition hover:text-[#F5F1EB]"
      >
        <span className="hidden sm:inline">{linkLabel}</span>
        <span className="sm:hidden">{linkLabel}</span>
        <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

function ProfileMiniCard({
  slug,
  name,
  bio,
  avatarUrl,
  color,
  avg,
  watched,
  watchedLabel,
  avgLabel,
  href,
}: {
  slug: string;
  name: string;
  bio: string | null;
  avatarUrl: string | null;
  color: string;
  avg: string;
  watched: number;
  watchedLabel: string;
  avgLabel: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="panel group flex items-center gap-4 p-5 transition hover:bg-white/[0.04]"
    >
      <ProfileAvatar
        slug={slug}
        name={name}
        color={color}
        imageUrl={avatarUrl}
        className="h-14 w-14 text-xl ring-2 ring-white/10"
      />
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl font-semibold text-[#F5F1EB]">{name}</p>
        {bio ? <p className="mt-1 line-clamp-1 text-sm text-[#A8A096]">{bio}</p> : null}
        <p className="mt-1 text-sm text-[#8A827A]">
          <span style={{ color }}>{avg}</span> {avgLabel} <span className="mx-1.5 text-white/20">·</span> {watched} {watchedLabel}
        </p>
      </div>
      <ArrowRight size={18} className="shrink-0 text-[#6E6760] transition-transform group-hover:translate-x-1 group-hover:text-[#C9A84C]" />
    </Link>
  );
}

function EmptyInline({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="panel flex flex-col items-start gap-2 p-6 sm:p-8">
      <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.04] text-[#8A827A]">
        {icon}
      </div>
      <p className="font-display text-xl font-semibold text-[#F5F1EB]">{title}</p>
      <p className="max-w-md text-sm leading-relaxed text-[#A8A096]">{description}</p>
      <div className="mt-3">{action}</div>
    </div>
  );
}
