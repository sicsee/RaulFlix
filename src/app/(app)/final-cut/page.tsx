import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock3, Clapperboard, Film, Star, Ticket } from "lucide-react";
import { FinalCutShare } from "@/components/final-cut-share";
import { FinalCutPeriodSelect } from "@/components/final-cut-period-select";
import { getCurrentSession } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
import { formatRating } from "@/lib/utils";
import { getMonthlyFinalCut } from "@/server/stats";

export const dynamic = "force-dynamic";
export const metadata = { title: "Meu mês em filmes" };

function monthAtSaoPaulo(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return new Date(Date.UTC(year, month - 2, 1));
}

function parsePeriod(value: string | undefined, latest: Date) {
  const match = value?.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (!match) return latest;
  const requested = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  return requested > latest ? latest : requested;
}

function formatMinutes(minutes: number, locale: "pt" | "en") {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours === 0) return locale === "pt" ? `${remainder} min` : `${remainder} min`;
  return `${hours}${locale === "pt" ? "h" : "h"}${remainder ? ` ${remainder} min` : ""}`;
}

function formatWatchedDate(date: Date, locale: "pt" | "en") {
  return new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "en-US", { day: "numeric", month: "short", timeZone: "UTC" }).format(date);
}

export default async function FinalCutPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string; period?: string }>;
}) {
  const [{ locale }, session, query] = await Promise.all([getI18n(), getCurrentSession(), searchParams]);
  const latestMonth = monthAtSaoPaulo(new Date());
  const selectedMonth = parsePeriod(query.period, latestMonth);
  const monthPeriod = `${selectedMonth.getUTCFullYear()}-${String(selectedMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  const isAdmin = session?.role === "admin";
  const slug = isAdmin && query.profile === "ester" ? "ester" : (session?.profile ?? "nicolas");
  const data = await getMonthlyFinalCut(slug, selectedMonth);
  if (!data) return null;
  const isPt = locale === "pt";
  const monthLabel = new Intl.DateTimeFormat(isPt ? "pt-BR" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(selectedMonth);
  const periodOptions = Array.from({ length: 12 }, (_, index) => new Date(Date.UTC(latestMonth.getUTCFullYear(), latestMonth.getUTCMonth() - index, 1)));
  const average = data.averageRating == null ? "—" : formatRating(data.averageRating);
  const longestMovie = data.movies.filter((entry) => entry.mediaType !== "tv").sort((a, b) => (b.runtime ?? 0) - (a.runtime ?? 0))[0];
  const backgroundImagePath = data.backgroundMovie?.backdropPath ?? data.backgroundMovie?.posterPath ?? null;

  return (
    <div className="space-y-8 pb-10 sm:space-y-10">
      <section className="relative isolate min-h-[400px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[radial-gradient(ellipse_at_78%_22%,rgba(201,169,110,.16),transparent_34%),linear-gradient(135deg,#171716,#101215_62%,#0b0c0e)] p-4 sm:min-h-[440px] sm:rounded-3xl sm:p-0">
        {backgroundImagePath ? <img src={`/api/tmdb/image?path=${encodeURIComponent(backgroundImagePath)}&size=w1280`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[.22]" /> : null}
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(10,11,13,.78),rgba(10,11,13,.72)_65%,rgba(10,11,13,.68))]" />
        <div className="absolute inset-y-0 right-0 w-[38%] bg-[radial-gradient(ellipse_at_70%_52%,rgba(232,201,122,.13),transparent_62%)]" />
        <div className="relative z-10 flex min-h-[368px] flex-col justify-between gap-8 sm:min-h-[440px] sm:gap-10 sm:p-9 lg:p-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#E8C97A] sm:text-xs sm:tracking-[.2em]"><Clapperboard className="h-4 w-4" /> RaulFlix · {isPt ? "Retrospectiva" : "Monthly recap"}</p>
            {isAdmin ? <div className="flex rounded-xl border border-white/10 bg-black/20 p-1 text-xs">
              {(["nicolas", "ester"] as const).map((profile) => <Link key={profile} href={`/final-cut?profile=${profile}&period=${monthPeriod}`} className={`rounded-lg px-3 py-2 capitalize ${slug === profile ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>{profile}</Link>)}
            </div> : null}
          </div>
          <div className="max-w-3xl">
            <p className="flex items-center gap-2 text-xs text-white/55 sm:text-sm"><CalendarDays className="h-4 w-4 shrink-0" />{isPt ? "Sua retrospectiva de" : "Your recap for"} {monthLabel}</p>
            <h1 className="font-display mt-3 max-w-2xl text-[2.6rem] font-semibold leading-[.98] tracking-[-.045em] text-[#F5F1EB] sm:text-7xl">{isPt ? "Meu mês em filmes" : "My month in films"}<span className="text-[#E8B84E]">.</span></h1>
            <p className="mt-3 text-sm text-white/65 sm:mt-4 sm:text-lg">{data.profileName}{isPt ? " em filmes, no último mês." : " in movies, last month."}</p>
            <div className="mt-6 grid grid-cols-3 gap-3 sm:mt-7 sm:flex sm:flex-wrap sm:items-end sm:gap-x-8 sm:gap-y-5">
              <div className="min-w-0"><p className="font-display text-4xl font-semibold leading-none text-white sm:text-7xl">{data.watchedCount}</p><p className="mt-2 text-[9px] uppercase leading-tight tracking-[.1em] text-white/50 sm:text-xs sm:tracking-[.15em]">{isPt ? "títulos assistidos" : "titles watched"}</p></div>
              <div className="min-w-0"><p className="font-display truncate text-2xl font-semibold text-[#E8C97A] sm:text-3xl">{average}</p><p className="mt-2 text-[9px] uppercase leading-tight tracking-[.1em] text-white/50 sm:text-xs sm:tracking-[.15em]">{isPt ? "nota média /10" : "average rating /10"}</p></div>
              <div className="min-w-0"><p className="font-display truncate text-2xl font-semibold text-white sm:text-3xl">{formatMinutes(data.totalMinutes, locale)}</p><p className="mt-2 text-[9px] uppercase leading-tight tracking-[.1em] text-white/50 sm:text-xs sm:tracking-[.15em]">{isPt ? "tempo de tela" : "screen time"}</p></div>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-white/40">{isPt ? "Seu mês, em poucas cenas" : "Your month in a few scenes"}</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-white">{monthLabel}</h2>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <FinalCutPeriodSelect
            period={monthPeriod}
            profile={isAdmin ? slug : undefined}
            options={periodOptions.map((period) => ({
              value: `${period.getUTCFullYear()}-${String(period.getUTCMonth() + 1).padStart(2, "0")}`,
              label: new Intl.DateTimeFormat(isPt ? "pt-BR" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(period),
            }))}
          />
          {data.watchedCount > 0 ? <FinalCutShare monthLabel={monthLabel} profileName={data.profileName} watchedCount={data.watchedCount} totalMinutes={data.totalMinutes} averageRating={data.averageRating} favoriteGenre={data.favoriteGenres[0]?.name ?? null} backgroundImage={backgroundImagePath ? `/api/tmdb/image?path=${encodeURIComponent(backgroundImagePath)}&size=w1280` : null} watchedMovies={data.movies.map(({ posterPath, rating }) => ({ posterPath, rating }))} topMovies={data.topMovies.map(({ posterPath, rating }) => ({ posterPath, rating }))} /> : null}
        </div>
      </div>

      {data.watchedCount === 0 ? (
        <section className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
          <Ticket className="mx-auto h-8 w-8 text-white/35" />
          <h3 className="font-display mt-4 text-xl font-semibold text-white">{isPt ? "Este mês ainda está em branco" : "This month is still blank"}</h3>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-white/50">{isPt ? "Quando houver filmes marcados como assistidos neste período, sua retrospectiva reúne aqui os números e os destaques." : "Once films are marked watched in this period, your recap will gather the stats and highlights here."}</p>
        </section>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl border border-white/[0.07] bg-[#15171b] p-5"><div className="flex items-center gap-2 text-white/45"><Film className="h-4 w-4" /><span className="text-xs uppercase tracking-wider">{isPt ? "Dias com filme" : "Days with a film"}</span></div><p className="font-display mt-4 text-3xl font-semibold text-white">{data.daysWatched}</p></article>
            <article className="rounded-2xl border border-white/[0.07] bg-[#15171b] p-5"><div className="flex items-center gap-2 text-white/45"><Clock3 className="h-4 w-4" /><span className="text-xs uppercase tracking-wider">{isPt ? "Filme mais longo" : "Longest film"}</span></div><p className="font-display mt-4 truncate text-xl font-semibold text-white">{longestMovie?.title ?? "—"}</p><p className="mt-1 text-xs text-white/45">{longestMovie?.runtime ? formatMinutes(longestMovie.runtime, locale) : "—"}</p></article>
            <article className="rounded-2xl border border-white/[0.07] bg-[#15171b] p-5"><div className="flex items-center gap-2 text-white/45"><Star className="h-4 w-4" /><span className="text-xs uppercase tracking-wider">{isPt ? "Gênero do mês" : "Genre of the month"}</span></div><p className="font-display mt-4 truncate text-2xl font-semibold text-[#E8C97A]">{data.favoriteGenres[0]?.name ?? "—"}</p><p className="mt-1 text-xs text-white/45">{data.favoriteGenres[0] ? `${data.favoriteGenres[0].count} ${isPt ? "filmes" : "films"}` : isPt ? "Sem gênero registrado" : "No genre recorded"}</p></article>
            <article className="rounded-2xl border border-white/[0.07] bg-[#15171b] p-5"><div className="flex items-center gap-2 text-white/45"><Star className="h-4 w-4" /><span className="text-xs uppercase tracking-wider">{isPt ? "Nota média" : "Average rating"}</span></div><p className="font-display mt-4 text-3xl font-semibold text-white">{average}<span className="ml-1 text-sm font-normal text-white/40">/10</span></p></article>
          </section>

          <section className="space-y-4">
            <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-white/40">{isPt ? "Em destaque" : "In the spotlight"}</p><h2 className="font-display mt-2 text-2xl font-semibold text-white">{isPt ? "Os favoritos do mês" : "The month's favorites"}</h2></div>
            {data.topMovies.length ? <div className="grid gap-4 sm:grid-cols-3">{data.topMovies.map((movie, index) => <Link key={`${movie.mediaType ?? "movie"}-${movie.id}`} href={movie.mediaType === "tv" ? `/series/${movie.id}` : `/movies/${movie.id}`} className="group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#15171b] p-3 transition hover:border-white/15 hover:bg-white/[0.04]">
              <span className="font-display w-7 text-center text-2xl font-semibold text-[#E8C97A]">{index + 1}</span>
              <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg bg-black/30">{movie.posterPath ? <Image src={`https://image.tmdb.org/t/p/w185${movie.posterPath}`} alt="" fill className="object-cover transition group-hover:scale-105" sizes="64px" /> : null}</div>
              <div className="min-w-0"><p className="line-clamp-2 font-medium text-white">{movie.title}</p><p className="mt-1 text-xs text-white/45">{movie.releaseYear ?? "—"}</p><p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#E8C97A]"><Star className="h-3 w-3 fill-current" />{movie.rating == null ? "—" : formatRating(movie.rating)}<span className="text-xs font-normal text-white/40">/10</span></p></div>
            </Link>)}</div> : <p className="rounded-xl border border-dashed border-white/10 p-5 text-sm text-white/45">{isPt ? "Nenhum filme recebeu nota neste período." : "No films were rated during this period."}</p>}
          </section>

          <section className="space-y-4">
            <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-white/40">{isPt ? "A linha do tempo" : "The timeline"}</p><h2 className="font-display mt-2 text-2xl font-semibold text-white">{isPt ? "O que você assistiu" : "What you watched"}</h2></div>
            <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-[#15171b] px-4 sm:px-6">{data.latestMovies.map((movie) => <Link key={`${movie.mediaType ?? "movie"}-${movie.id}`} href={movie.mediaType === "tv" ? `/series/${movie.id}` : `/movies/${movie.id}`} className="flex items-center gap-4 py-4">
              <span className="w-14 shrink-0 text-xs text-white/40">{formatWatchedDate(movie.watchedAt, locale)}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">{movie.title}</span>
              {movie.rating != null ? <span className="inline-flex shrink-0 items-center gap-1 text-sm text-[#E8C97A]"><Star className="h-3 w-3 fill-current" />{formatRating(movie.rating)}</span> : <span className="text-xs text-white/30">—</span>}
            </Link>)}</div>
          </section>
        </>
      )}
    </div>
  );
}
