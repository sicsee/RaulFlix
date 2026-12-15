import { getCurrentSession } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
import { CuratedMovieLists } from "@/components/curated-movie-lists";
import { getCuratedListsPageData } from "@/server/movie-lists";

export const dynamic = "force-dynamic";
export const metadata = { title: "Listas" };

export default async function ListsPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  const [{ locale }, session, query] = await Promise.all([getI18n(), getCurrentSession(), searchParams]);
  const isAdmin = session?.role === "admin";
  const profileSlug = isAdmin && query.profile === "ester" ? "ester" : session?.profile ?? "nicolas";
  const data = await getCuratedListsPageData(profileSlug, locale);
  if (!data) return null;

  return <CuratedMovieLists lists={data.lists} profile={data.profile} isAdmin={isAdmin} savedListKeys={data.savedListKeys} catalogUpdatedAt={data.catalogUpdatedAt} catalogReady={data.catalogReady} locale={locale} />;
}
