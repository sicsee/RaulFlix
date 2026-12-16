import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ArrowLeft, Star, Tv } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";
import { SeriesDetailActions } from "@/components/series-detail-actions";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/tmdb-image";
import { ProfileAvatar } from "@/components/profile-avatar";
import { MovieStoryShare } from "@/components/movie-story-share";

export const dynamic = "force-dynamic";

export default async function SeriesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [series, session] = await Promise.all([
    prisma.tvSeries.findUnique({ where: { id }, include: { entries: { include: { profile: true } }, top10: { include: { profile: true } } } }),
    getCurrentSession(),
  ]);
  if (!series) notFound();
  const admin = session?.role === "admin";
  const backdrop = tmdbBackdropUrl(series.backdropPath, "w1280");
  const poster = tmdbPosterUrl(series.posterPath, "w500");
  const avatarUrl = (profile: { slug: string; avatarUrl: string | null }) => profile.avatarUrl ? `/api/profiles/${profile.slug}/avatar` : null;
  return <div className="-mx-4 -mt-6 sm:-mx-6 lg:-mx-8">
    <section className="relative min-h-[340px] overflow-hidden bg-[#111315] sm:min-h-[410px] lg:min-h-[460px]">
      {backdrop ? <Image src={backdrop} alt="" fill priority className="object-cover" sizes="100vw"/> : null}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0E0D0C] via-black/55 to-black/20"/>
      <div className="relative mx-auto flex min-h-[340px] max-w-6xl items-end gap-6 px-4 py-7 sm:min-h-[410px] sm:px-6 sm:py-8 lg:min-h-[460px] lg:px-8">
        <div className="w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 shadow-xl sm:w-32 md:w-44">{poster ? <Image src={poster} alt={series.name} width={300} height={450} className="h-auto w-full" sizes="(max-width: 640px) 96px, (max-width: 768px) 128px, 176px"/> : <div className="grid aspect-[2/3] place-items-center"><Tv/></div>}</div>
        <div><Link href="/movies" className="absolute left-4 top-5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3 text-sm text-white/80 backdrop-blur transition hover:bg-black/55 sm:left-6 lg:left-8"><ArrowLeft size={16}/> Voltar ao catálogo</Link><p className="text-xs font-semibold uppercase tracking-widest text-[#E8C97A]">Série · {series.firstAirDate?.getFullYear() ?? "—"}</p><h1 className="font-display mt-2 text-4xl font-bold sm:text-6xl">{series.name}</h1><div className="mt-4 flex flex-wrap gap-4 text-sm text-white/65"><span className="inline-flex items-center gap-1"><CalendarDays size={15}/>{series.numberOfSeasons ?? "—"} temporadas</span>{series.voteAverageTmdb ? <span className="inline-flex items-center gap-1"><Star size={15}/> {Number(series.voteAverageTmdb).toFixed(1)} TMDB</span> : null}</div></div>
      </div>
    </section>
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-7 sm:px-6 lg:grid-cols-[1.5fr_1fr] lg:px-8">
      <div className="space-y-8"><section className="rounded-2xl border border-white/[0.07] bg-[#161514] p-5 sm:p-6"><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">Sinopse</p><p className="mt-4 leading-7 text-white/75">{series.overview || "Sem sinopse disponível."}</p></section><section className="space-y-4"><div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">Reviews de vocês</p><h2 className="mt-2 text-2xl font-semibold">Nossa memória dessa série</h2></div>{series.entries.length ? <div className="grid gap-3 md:grid-cols-2">{series.entries.map((entry) => <article key={entry.id} className="rounded-2xl border border-white/[0.07] bg-[#121110] p-5"><div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><ProfileAvatar slug={entry.profile.slug} name={entry.profile.displayName} color={entry.profile.themeColor} imageUrl={entry.profile.avatarUrl} className="h-10 w-10"/><div><p className="text-sm font-semibold">{entry.profile.displayName}</p><p className="text-xs text-white/45">{entry.status === "WATCHED" ? `Assistiu em ${entry.watchedDate?.toLocaleDateString("pt-BR") ?? "data não informada"}` : "Está na lista para assistir"}</p></div></div>{entry.rating != null ? <div className="text-right"><span className="text-2xl font-bold">{Number(entry.rating)}</span><span className="block text-xs text-white/45">/10</span></div> : null}</div><span className={`mt-4 inline-flex rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${entry.status === "WATCHED" ? "bg-emerald-400/10 text-emerald-200" : "bg-white/[0.06] text-white/60"}`}>{entry.status === "WATCHED" ? "Assistida" : "Quero assistir"}</span><p className="mt-4 min-h-6 text-sm italic text-white/60">{entry.reviewShort || "Sem comentário por enquanto."}</p>{entry.status === "WATCHED" && entry.rating != null ? <div className="mt-4 border-t border-white/[0.07] pt-4"><MovieStoryShare movieTitle={series.name} releaseYear={series.firstAirDate?.getFullYear() ?? null} posterPath={series.posterPath} backdropPath={series.backdropPath} rating={Number(entry.rating)} profileName={entry.profile.displayName} profileColor={entry.profile.themeColor} profileAvatarUrl={avatarUrl(entry.profile)}/></div> : null}</article>)}</div> : <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-white/50">Ainda não há avaliações desta série.</div>}</section></div>
      <SeriesDetailActions seriesId={series.id} entries={series.entries.map((e) => ({ profile: e.profile.slug, status: e.status, rating: e.rating ? Number(e.rating) : null, watchedDate: e.watchedDate?.toISOString().slice(0,10) ?? null, reviewShort: e.reviewShort, isFavorite: e.isFavorite }))} accountProfile={session?.profile ?? "nicolas"} isAdmin={admin} top10={series.top10.map((e) => e.profile.slug)}/>
    </div>
  </div>;
}
