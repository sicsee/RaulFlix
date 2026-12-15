import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock3, Clapperboard, Film, Star, Ticket } from "lucide-react";
import { FinalCutShare } from "@/components/final-cut-share";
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
  const backgroundMovies = data.movies.filter((movie) => movie.posterPath).slice(0, 6);
  const periodOptions = Array.from({ length: 12 }, (_, index) => new Date(Date.UTC(latestMonth.getUTCFullYear(), latestMonth.getUTCMonth() - index, 1)));
  const average = data.averageRating == null ? "—" : formatRating(data.averageRating);
  const longestMovie = [...data.movies].sort((a, b) => (b.runtime ?? 0) - (a.runtime ?? 0))[0];

  return (
    <div className="space-y-8 pb-10 sm:space-y-10">
      <section className="relative isolate min-h-[360px] overflow-hidden rounded-3xl border border-white/[0.08] bg-[#141310] sm:min-h-[440px]">
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-3 opacity-45">
          {backgroundMovies.map((movie, index) => <div key={`${movie.id}-${index}`} className="relative overflow-hidden bg-[#141310]">{movie.posterPath ? <Image src={`https://image.tmdb.org/t/p/w500${movie.posterPath}`} alt="" fill priority={index < 2} className="object-cover" sizes="(max-width: 768px) 50vw, 35vw" /> : null}</div>)}
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(10,11,13,.96),rgba(10,11,13,.62)_65%,rgba(10,11,13,.35))]" />
        <div className="relative z-10 flex min-h-[360px] flex-col justify-between gap-10 p-5 sm:min-h-[440px] sm:p-9 lg:p-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-[#E8C97A]"><Clapperboard className="h-4 w-4" /> RaulFlix · {isPt ? "Retrospectiva" : "Monthly recap"}</p>
            {isAdmin ? <div className="flex rounded-xl border border-white/10 bg-black/20 p-1 text-xs">
              {(["nicolas", "ester"] as const).map((profile) => <Link key={profile} href={`/final-cut?profile=${profile}&period=${monthPeriod}`} className={`rounded-lg px-3 py-2 capitalize ${slug === profile ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>{profile}</Link>)}
            </div> : null}
          </div>
          <div className="max-w-3xl">
            <p className="flex items-center gap-2 text-sm text-white/55"><CalendarDays className="h-4 w-4" />{isPt ? "Sua retrospectiva de" : "Your recap for"} {monthLabel}</p>
            <h1 className="font-display mt-3 max-w-2xl text-5xl font-semibold leading-[.98] tracking-[-.04em] text-[#F5F1EB] sm:text-7xl">{isPt ? "Meu mês em filmes" : "My month in films"}<span className="text-[#E8B84E]">.</span></h1>
            <p className="mt-4 text-base text-white/65 sm:text-lg">{data.profileName}{isPt ? " em filmes, no último mês." : " in movies, last month."}</p>
            <div className="mt-7 flex flex-wrap items-end gap-x-8 gap-y-5">
              <div><p className="font-display text-6xl font-semibold leading-none text-white sm:text-7xl">{data.watchedCount}</p><p className="mt-2 text-xs uppercase tracking-[.15em] text-white/50">{isPt ? "filmes assistidos" : "films watched"}</p></div>
              <div className="h-12 w-px bg-white/15" />
              <div><p className="font-display text-3xl font-semibold text-[#E8C97A]">{average}</p><p className="mt-2 text-xs uppercase tracking-[.15em] text-white/50">{isPt ? "nota média /10" : "average rating /10"}</p></div>
              <div className="h-12 w-px bg-white/15" />
              <div><p className="font-display text-3xl font-semibold text-white">{formatMinutes(data.totalMinutes, locale)}</p><p className="mt-2 text-xs uppercase tracking-[.15em] text-white/50">{isPt ? "tempo de tela" : "screen time"}</p></div>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-white/40">{isPt ? "Seu mês, em poucas cenas" : "Your month in a few scenes"}</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-white">{monthLabel}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <form action="/final-cut" method="get" className="flex items-center gap-2">
            {isAdmin ? <input type="hidden" name="profile" value={slug} /> : null}
            <select name="period" defaultValue={monthPeriod} className="h-11 rounded-xl border border-white/10 bg-[#14171c] px-3 text-sm text-white/80 outline-none focus:border-[#C9A96E]/50">
              {periodOptions.map((period) => {
                const value = `${period.getUTCFullYear()}-${String(period.getUTCMonth() + 1).padStart(2, "0")}`;
                const label = new Intl.DateTimeFormat(isPt ? "pt-BR" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(period);
                return <option key={value} value={value}>{label}</option>;
              })}
            </select>
            <button type="submit" className="h-11 rounded-xl border border-white/10 px-3 text-sm text-white/70 transition hover:bg-white/[0.05]">{isPt ? "Ver mês" : "View month"}</button>
          </form>
          {data.watchedCount > 0 ? <FinalCutShare monthLabel={monthLabel} profileName={data.profileName} watchedCount={data.watchedCount} totalMinutes={data.totalMinutes} averageRating={data.averageRating} favoriteGenre={data.favoriteGenres[0]?.name ?? null} watchedMovies={data.movies.map(({ posterPath, rating }) => ({ posterPath, rating }))} topMovies={data.topMovies.map(({ posterPath, rating }) => ({ posterPath, rating }))} /> : null}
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
            {data.topMovies.length ? <div className="grid gap-4 sm:grid-cols-3">{data.topMovies.map((movie, index) => <Link key={movie.id} href={`/movies/${movie.id}`} className="group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#15171b] p-3 transition hover:border-white/15 hover:bg-white/[0.04]">
              <span className="font-display w-7 text-center text-2xl font-semibold text-[#E8C97A]">0{index + 1}</span>
              <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg bg-black/30">{movie.posterPath ? <Image src={`https://image.tmdb.org/t/p/w185${movie.posterPath}`} alt="" fill className="object-cover transition group-hover:scale-105" sizes="64px" /> : null}</div>
              <div className="min-w-0"><p className="line-clamp-2 font-medium text-white">{movie.title}</p><p className="mt-1 text-xs text-white/45">{movie.releaseYear ?? "—"}</p><p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#E8C97A]"><Star className="h-3 w-3 fill-current" />{movie.rating == null ? "—" : formatRating(movie.rating)}<span className="text-xs font-normal text-white/40">/10</span></p></div>
            </Link>)}</div> : <p className="rounded-xl border border-dashed border-white/10 p-5 text-sm text-white/45">{isPt ? "Nenhum filme recebeu nota neste período." : "No films were rated during this period."}</p>}
          </section>

          <section className="space-y-4">
            <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-white/40">{isPt ? "A linha do tempo" : "The timeline"}</p><h2 className="font-display mt-2 text-2xl font-semibold text-white">{isPt ? "O que você assistiu" : "What you watched"}</h2></div>
            <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-[#15171b] px-4 sm:px-6">{data.latestMovies.map((movie) => <Link key={movie.id} href={`/movies/${movie.id}`} className="flex items-center gap-4 py-4">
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
