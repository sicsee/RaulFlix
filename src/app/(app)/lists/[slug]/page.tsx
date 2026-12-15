import { notFound } from "next/navigation";
import { MovieListCatalog } from "@/components/movie-list-catalog";
import { getCurrentSession } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
import { getCuratedListDetailData } from "@/server/movie-lists";

export const dynamic = "force-dynamic";

export default async function CuratedListPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ profile?: string }>;
}) {
  const [{ slug }, query, { locale }, session] = await Promise.all([params, searchParams, getI18n(), getCurrentSession()]);
  const isAdmin = session?.role === "admin";
  const profileSlug = isAdmin && query.profile === "ester" ? "ester" : session?.profile ?? "nicolas";
  const data = await getCuratedListDetailData(profileSlug, slug, locale);
  if (!data) notFound();
  if (data.movies.length === 0) {
    return <div className="rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center"><h1 className="font-display text-2xl font-semibold text-white">{data.title}</h1><p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-white/50">{locale === "pt" ? "Esta lista ainda não tem um catálogo local. Atualize as listas para carregar os filmes." : "This list does not have a local catalog yet. Update the lists to load films."}</p></div>;
  }
  return <MovieListCatalog list={{ slug: data.slug, title: data.title, description: data.description, movies: data.movies }} profile={data.profile} saved={data.saved} watchedIds={data.watchedIds} percent={data.percent} locale={locale} catalogUpdatedAt={data.catalogUpdatedAt} />;
}
