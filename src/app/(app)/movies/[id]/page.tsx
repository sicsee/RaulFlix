import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, ExternalLink, Film, Heart, Star } from "lucide-react";
import { getMovieById } from "@/server/movies";
import { getI18n } from "@/lib/locale";
import { formatRating, formatRuntime, formatDate } from "@/lib/utils";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/tmdb-image";
import { MovieDetailActions } from "@/components/movie-detail-actions";
import { ProfileAvatar } from "@/components/profile-avatar";
import { MovieStoryShare } from "@/components/movie-story-share";
import { getCurrentSession } from "@/lib/auth";
import { getProfileAssetFlags, isProxyableAvatarUrl } from "@/server/profiles";

export const revalidate = 30;

function profileAccent(slug: string | null | undefined) {
  if (slug === "nicolas") return "#8EAE9A";
  if (slug === "ester") return "#D4A0A0";
  return "#C9A96E";
}

export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const movie = await getMovieById(id);
  if (!movie) notFound();
  const [{ locale, dict: t }, session, profileImageFlags] = await Promise.all([getI18n(), getCurrentSession(), getProfileAssetFlags()]);
  const isPt = locale === "pt";
  const d = t.movie_detail;

  const backdrop = tmdbBackdropUrl(movie.backdropPath, "w1280");
  const poster = tmdbPosterUrl(movie.posterPath, "w500");
  const director = movie.director;
  const castNames = movie.cast?.split(",").map((name) => name.trim()).filter(Boolean) ?? [];
  const entries = movie.entries.map((entry) => ({
    id: entry.id,
    profileId: entry.profileId,
    profileName: entry.profile.displayName,
    profileSlug: entry.profile.slug,
    profileAvatarColor: entry.profile.themeColor,
    profileAvatarUrl: profileImageFlags.get(entry.profile.slug)?.hasAvatar || isProxyableAvatarUrl(entry.profile.avatarUrl)
      ? `/api/profiles/${entry.profile.slug}/image?asset=avatar&v=${entry.profile.updatedAt.getTime()}`
      : entry.profile.avatarUrl,
    rating: entry.rating == null ? null : Number(entry.rating),
    status: entry.status,
    reviewShort: entry.reviewShort,
    reviewLong: entry.reviewLong,
    watchedAt: entry.watchedDate?.toISOString() ?? null,
    watchedDate: entry.watchedDate?.toISOString() ?? null,
    isFavorite: entry.isFavorite,
  }));
  const top10Slugs = movie.top10.map((item) => item.profile.slug as "nicolas" | "ester");
  const mediaLabel = isPt ? "Filme" : "Movie";

  return (
    <div className="-mx-4 -mt-6 sm:-mx-6 lg:-mx-8">
      {/* ── Hero ───────────────────────────────────────────────────── */}
      <section className="relative min-h-[340px] overflow-hidden sm:min-h-[410px] lg:min-h-[460px]">
        {backdrop ? (
          <Image
            src={backdrop}
            alt=""
            fill
            priority
            className="object-cover object-[center_20%]"
            sizes="100vw"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1f1a15] via-[#141210] to-[#0E0D0C]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E0D0C] via-[#0E0D0C]/60 to-[#0E0D0C]/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0E0D0C]/90 via-[#0E0D0C]/40 to-transparent" />

        <div className="relative mx-auto flex min-h-[340px] max-w-6xl flex-col justify-end px-4 pb-7 pt-20 sm:min-h-[410px] sm:px-6 sm:pb-8 lg:min-h-[460px] lg:px-8">
          <Link href="/movies" className="absolute left-4 top-5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3 text-sm text-white/80 backdrop-blur transition hover:bg-black/55 sm:left-6 lg:left-8"><ArrowLeft size={16}/>{isPt ? "Voltar aos filmes" : "Back to movies"}</Link>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:gap-8">
            {/* Poster (desktop) */}
            <div className="hidden shrink-0 md:block">
              <div className="relative aspect-[2/3] w-44 overflow-hidden rounded-xl border border-white/10 bg-[#1A1917] shadow-[0_20px_60px_rgba(0,0,0,0.6)] lg:w-52">
                {poster ? (
                  <Image
                    src={poster}
                    alt={movie.title}
                    fill
                    priority
                    className="object-cover"
                    sizes="208px"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Film size={28} className="text-[#5A5550]" />
                  </div>
                )}
              </div>
            </div>

            {/* Info */}
            <div className="max-w-3xl pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-white/10 bg-black/25 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D5CABB]">
                  {mediaLabel}
                </span>
                {top10Slugs.includes("nicolas") && (
                  <span className="inline-flex items-center rounded-full border border-[#8EAE9A]/20 bg-[#8EAE9A]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#B8D4C4]">
                    Top 10 Nicolas
                  </span>
                )}
                {top10Slugs.includes("ester") && (
                  <span className="inline-flex items-center rounded-full border border-[#D4A0A0]/20 bg-[#D4A0A0]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E7CACA]">
                    Top 10 Ester
                  </span>
                )}
              </div>

              <p className="mt-4 flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-[#C9A96E]/80">
                <span className="h-px w-5 bg-[#C9A96E]/40" />
                {movie.releaseYear ?? "—"}
                {director ? <span className="text-white/30">·</span> : null}
                {director ? <span className="tracking-normal text-[#D5CABB]/80">{director}</span> : null}
              </p>

              <h1 className="font-display mt-3 text-4xl font-semibold leading-[0.95] tracking-[-0.03em] text-[#F5F1EB] sm:text-5xl lg:text-6xl">
                {movie.title}
              </h1>
              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="mt-3 text-sm italic text-[#8A827A]">{movie.originalTitle}</p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#D5CABB]">
                {movie.releaseYear && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={14} className="text-[#C9A96E]" />
                    {movie.releaseYear}
                  </span>
                )}
                {movie.runtime && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={14} className="text-[#C9A96E]" />
                    {formatRuntime(movie.runtime)}
                  </span>
                )}
                {movie.voteAverageTmdb != null && (
                  <span className="inline-flex items-center gap-1.5">
                    <Star size={14} className="fill-[#C9A96E] text-[#C9A96E]" />
                    {formatRating(Number(movie.voteAverageTmdb))} <span className="text-[#8A827A]">TMDB</span>
                  </span>
                )}
                {typeof (movie as { coupleRating?: number | null }).coupleRating === "number" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A96E]/20 bg-[#C9A96E]/10 px-2.5 py-1 text-[#E8C97A]">
                    <Heart size={13} className="fill-current" />
                    {formatRating((movie as { coupleRating?: number }).coupleRating)}
                    <span className="text-[#C9A96E]/70">RaulFlix</span>
                  </span>
                )}
              </div>

              {movie.genres.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {movie.genres.map((g) => (
                    <span
                      key={g.genre.id}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-[#D5CABB]"
                    >
                      {g.genre.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Mobile poster + quick actions row */}
              <div className="mt-6 flex items-start gap-4 md:hidden">
                <div className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#1A1917] shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
                  {poster ? (
                    <Image src={poster} alt={movie.title} fill className="object-cover" sizes="112px" />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Film size={22} className="text-[#5A5550]" />
                    </div>
                  )}
                </div>
                <p className="pt-1 text-sm leading-relaxed text-[#B9B1A8] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:6] overflow-hidden">
                  {movie.overview || (isPt ? "Sem sinopse disponível por enquanto." : "No overview available yet.")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Content ────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div className="space-y-8">
            {movie.overview && (
              <section className="rounded-2xl border border-white/[0.07] bg-[#161514] p-5 sm:p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">{d.overview}</p>
                <p className="mt-4 hidden text-[15px] leading-[1.85] text-[#D5CABB] md:block">{movie.overview}</p>
                <p className="mt-4 text-[15px] leading-[1.8] text-[#D5CABB] md:hidden">{movie.overview}</p>
              </section>
            )}

            {castNames.length > 0 && (
              <section className="rounded-2xl border border-white/[0.07] bg-[#161514] p-5 sm:p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">{d.cast}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#D5CABB]">{castNames.join(", ")}</p>
              </section>
            )}

            <section className="space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">{d.yourReviews}</p>
                <h2 className="font-display mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#F5F1EB]">
                  {isPt ? "Nossa memória desse filme" : "Our memory of this film"}
                </h2>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {entries.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-5 text-sm text-[#8A827A] md:col-span-2">
                    {d.noReviews}
                  </div>
                )}
                {entries.map((entry) => {
                  const accent = profileAccent(entry.profileSlug);
                  const review = entry.reviewLong?.trim() || entry.reviewShort?.trim();
                  return (
                    <article key={entry.id} className="rounded-2xl border border-white/[0.07] bg-[#121110] p-5" style={{ boxShadow: `inset 0 1px 0 ${accent}22` }}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <ProfileAvatar slug={String(entry.profileSlug)} name={entry.profileName} color={accent} className="h-9 w-9 text-xs" />
                          <div>
                            <p className="text-sm font-semibold text-[#F5F1EB]">{entry.profileName}</p>
                            <p className="text-[11px] text-[#8A827A]">
                              {entry.watchedAt ? `${d.watchedOn} ${formatDate(entry.watchedAt, locale)}` : (isPt ? "Sem data" : "No date")}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-xl font-semibold text-[#F5F1EB]">
                            {typeof entry.rating === "number" ? formatRating(entry.rating) : "—"}
                          </p>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#8A827A]">/10</p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${entry.status === "WATCHED" ? "bg-[#2f6b4f]/20 text-[#BFE3CF]" : "bg-white/[0.06] text-[#D5CABB]"}`}>
                          {entry.status === "WATCHED" ? t.common.watched : t.common.watchlist}
                        </span>
                      </div>
                      {review ? (
                        <p className="mt-4 text-sm leading-relaxed text-[#D5CABB]">{review}</p>
                      ) : (
                        <p className="mt-4 text-sm italic text-[#6D6761]">
                          {isPt ? "Sem comentário por enquanto." : "No comment yet."}
                        </p>
                      )}
                      {entry.status === "WATCHED" && typeof entry.rating === "number" && (session?.role === "admin" || session?.profile === entry.profileSlug) ? (
                        <div className="mt-4 border-t border-white/[0.06] pt-3">
                          <MovieStoryShare
                            movieTitle={movie.title}
                            releaseYear={movie.releaseYear ?? null}
                            posterPath={movie.posterPath}
                            backdropPath={movie.backdropPath}
                            rating={entry.rating}
                            profileName={entry.profileName}
                            profileColor={accent}
                            profileAvatarUrl={entry.profileAvatarUrl}
                          />
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-white/[0.07] bg-[#161514] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">{d.details}</p>
              <dl className="mt-4 space-y-4 text-sm">
                {director && (
                  <div>
                    <dt className="text-[#8A827A]">{d.director}</dt>
                    <dd className="mt-1 text-[#F5F1EB]">{director}</dd>
                  </div>
                )}
                {movie.releaseDate && (
                  <div>
                    <dt className="text-[#8A827A]">{d.releaseDate}</dt>
                    <dd className="mt-1 text-[#F5F1EB]">{formatDate(movie.releaseDate, locale)}</dd>
                  </div>
                )}
                {movie.runtime && (
                  <div>
                    <dt className="text-[#8A827A]">{d.runtime}</dt>
                    <dd className="mt-1 text-[#F5F1EB]">{formatRuntime(movie.runtime)}</dd>
                  </div>
                )}
                {movie.originalLanguage && (
                  <div>
                    <dt className="text-[#8A827A]">{isPt ? "Idioma original" : "Original language"}</dt>
                    <dd className="mt-1 uppercase text-[#F5F1EB]">{movie.originalLanguage}</dd>
                  </div>
                )}
                {movie.originalTitle && movie.originalTitle !== movie.title && (
                  <div>
                    <dt className="text-[#8A827A]">{d.originalTitle}</dt>
                    <dd className="mt-1 text-[#F5F1EB]">{movie.originalTitle}</dd>
                  </div>
                )}
              </dl>

              {movie.tmdbId && (
                <a
                  href={`https://www.themoviedb.org/movie/${movie.tmdbId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-2 text-sm text-[#C9A96E] underline decoration-[#C9A96E]/30 underline-offset-4 transition hover:text-[#E8C97A]"
                >
                  {isPt ? "Ver no TMDB" : "View on TMDB"} <ExternalLink size={14} />
                </a>
              )}
            </div>

            <MovieDetailActions
              movieId={movie.id}
              entries={entries.map((entry) => ({
                profileId: entry.profileId,
                profileSlug: (entry.profileSlug as "nicolas" | "ester" | null | undefined) ?? null,
                profileName: entry.profileName,
                avatarColor: entry.profileAvatarColor ?? null,
                profileAvatarUrl: entry.profileAvatarUrl,
                rating: typeof entry.rating === "number" ? entry.rating : null,
                status: entry.status,
                reviewShort: entry.reviewShort ?? null,
                reviewLong: entry.reviewLong ?? null,
              }))}
              top10Slugs={top10Slugs}
              accountProfile={session?.profile ?? "nicolas"}
              isAdmin={session?.role === "admin"}
              locale={locale}
            />

          </aside>
        </div>
      </div>
    </div>
  );
}
