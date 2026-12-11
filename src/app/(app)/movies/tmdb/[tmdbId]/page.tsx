import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Calendar, Clock, ExternalLink, Film, Plus, Star } from "lucide-react";
import { getI18n } from "@/lib/locale";
import { getMovieDetails } from "@/lib/tmdb";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/tmdb-image";
import { formatRating, formatRuntime } from "@/lib/utils";
import { getMovieByTmdbId } from "@/server/movies";

export default async function TmdbMovieDetailsPage({
  params,
}: {
  params: Promise<{ tmdbId: string }>;
}) {
  const { tmdbId: rawId } = await params;
  const tmdbId = Number(rawId);
  if (!Number.isSafeInteger(tmdbId) || tmdbId <= 0) notFound();

  const { locale, dict } = await getI18n();
  const existingMovie = await getMovieByTmdbId(tmdbId);
  if (existingMovie) redirect(`/movies/${existingMovie.id}`);

  let movie;
  try {
    movie = await getMovieDetails(tmdbId, locale === "en" ? "en-US" : "pt-BR");
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("TMDB_ERROR_404")) notFound();
    throw error;
  }

  const isPt = locale === "pt";
  const year = movie.release_date ? Number(movie.release_date.slice(0, 4)) || null : null;
  const poster = tmdbPosterUrl(movie.poster_path, "w500");
  const backdrop = tmdbBackdropUrl(movie.backdrop_path, "w1280");
  const title = movie.title || movie.original_title;

  return (
    <div className="-mx-4 -mt-6 sm:-mx-6 lg:-mx-8">
      <section className="relative min-h-[440px] overflow-hidden sm:min-h-[500px] lg:min-h-[560px]">
        {backdrop ? (
          <Image src={backdrop} alt="" fill priority sizes="100vw" className="object-cover object-[center_20%]" />
        ) : <div className="absolute inset-0 bg-gradient-to-br from-[#1f1a15] via-[#141210] to-[#0E0D0C]" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E0D0C] via-[#0E0D0C]/65 to-[#0E0D0C]/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0E0D0C]/85 via-[#0E0D0C]/35 to-transparent" />

        <div className="relative mx-auto flex min-h-[440px] max-w-[1400px] flex-col justify-end px-4 pb-8 pt-20 sm:min-h-[500px] sm:px-6 sm:pb-10 lg:min-h-[560px] lg:px-8">
          <Link href="/" className="mb-auto mt-2 inline-flex min-h-10 items-center gap-2 self-start rounded-xl border border-white/10 bg-black/25 px-3 text-sm text-white/75 backdrop-blur transition hover:border-white/20 hover:text-white">
            <ArrowLeft size={15} />{isPt ? "Voltar às sugestões" : "Back to suggestions"}
          </Link>

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:gap-8">
            <div className="hidden shrink-0 md:block">
              <div className="relative aspect-[2/3] w-44 overflow-hidden rounded-xl border border-white/10 bg-[#1A1917] shadow-[0_20px_60px_rgba(0,0,0,0.6)] lg:w-52">
                {poster ? <Image src={poster} alt={title} fill priority sizes="208px" className="object-cover" /> : <div className="flex h-full items-center justify-center"><Film size={28} className="text-[#5A5550]" /></div>}
              </div>
            </div>

            <div className="max-w-3xl pb-1">
              <span className="inline-flex items-center rounded-full border border-white/10 bg-black/25 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D5CABB]">
                {isPt ? "Sugestão do TMDB" : "TMDB suggestion"}
              </span>
              <p className="mt-4 flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-[#C9A96E]/80">
                <span className="h-px w-5 bg-[#C9A96E]/40" />{year ?? "—"}
                {movie.director ? <><span className="text-white/30">·</span><span className="tracking-normal text-[#D5CABB]/80">{movie.director}</span></> : null}
              </p>
              <h1 className="font-display mt-3 text-4xl font-semibold leading-[0.98] tracking-[-0.03em] text-[#F5F1EB] sm:text-5xl lg:text-6xl">{title}</h1>
              {movie.original_title && movie.original_title !== title ? <p className="mt-3 text-sm italic text-[#8A827A]">{movie.original_title}</p> : null}
              {movie.tagline ? <p className="mt-4 text-sm italic text-[#D5CABB]/80 sm:text-base">“{movie.tagline}”</p> : null}

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#D5CABB]">
                {year ? <span className="inline-flex items-center gap-1.5"><Calendar size={14} className="text-[#C9A96E]" />{year}</span> : null}
                {movie.runtime ? <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-[#C9A96E]" />{formatRuntime(movie.runtime, locale === "en" ? "en" : "pt-BR")}</span> : null}
                {movie.vote_average > 0 ? <span className="inline-flex items-center gap-1.5"><Star size={14} className="fill-[#C9A96E] text-[#C9A96E]" />{formatRating(movie.vote_average)} <span className="text-[#8A827A]">TMDB</span></span> : null}
              </div>

              {movie.genres?.length ? <div className="mt-4 flex flex-wrap gap-2">{movie.genres.map((genre) => <span key={genre.id} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-[#D5CABB]">{genre.name}</span>)}</div> : null}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href={`/add?tmdbId=${movie.id}`} className="btn-primary inline-flex min-h-12 items-center justify-center gap-2 px-5 text-sm font-semibold">
                  <Plus size={16} />{isPt ? "Adicionar filme" : "Add movie"}
                </Link>
                <Link href="/movies" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-5 text-sm text-white/70 transition hover:bg-white/[0.07] hover:text-white">
                  {dict.movies_page.title}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:px-8">
        <div className="space-y-6">
          <section className="rounded-2xl border border-white/[0.07] bg-[#161514] p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">{dict.movie_detail.overview}</p>
            <p className="mt-4 text-sm leading-[1.85] text-[#D5CABB] sm:text-[15px]">{movie.overview || (isPt ? "Sinopse não disponível." : "Overview unavailable.")}</p>
          </section>
          {movie.cast ? <section className="rounded-2xl border border-white/[0.07] bg-[#161514] p-5 sm:p-6"><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">{dict.movie_detail.cast}</p><p className="mt-3 text-sm leading-relaxed text-[#D5CABB]">{movie.cast}</p></section> : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-white/[0.07] bg-[#161514] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A827A]">{dict.movie_detail.details}</p>
            <dl className="mt-4 space-y-4 text-sm">
              {movie.director ? <div><dt className="text-[#8A827A]">{dict.movie_detail.director}</dt><dd className="mt-1 text-[#F5F1EB]">{movie.director}</dd></div> : null}
              {movie.release_date ? <div><dt className="text-[#8A827A]">{dict.movie_detail.releaseDate}</dt><dd className="mt-1 text-[#F5F1EB]">{new Intl.DateTimeFormat(locale === "en" ? "en" : "pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${movie.release_date}T12:00:00Z`))}</dd></div> : null}
              {movie.runtime ? <div><dt className="text-[#8A827A]">{dict.movie_detail.runtime}</dt><dd className="mt-1 text-[#F5F1EB]">{formatRuntime(movie.runtime, locale === "en" ? "en" : "pt-BR")}</dd></div> : null}
              {movie.original_language ? <div><dt className="text-[#8A827A]">{isPt ? "Idioma original" : "Original language"}</dt><dd className="mt-1 uppercase text-[#F5F1EB]">{movie.original_language}</dd></div> : null}
              {movie.original_title && movie.original_title !== title ? <div><dt className="text-[#8A827A]">{dict.movie_detail.originalTitle}</dt><dd className="mt-1 text-[#F5F1EB]">{movie.original_title}</dd></div> : null}
            </dl>
            <a href={`https://www.themoviedb.org/movie/${movie.id}`} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm text-[#C9A96E] underline decoration-[#C9A96E]/30 underline-offset-4 transition hover:text-[#E8C97A]">
              {isPt ? "Ver no TMDB" : "View on TMDB"}<ExternalLink size={14} />
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
