import { getCurrentSession } from "@/lib/auth";
import { SeriesLibrary } from "@/components/series-library";

export const dynamic = "force-dynamic";

export default async function SeriesPage() {
  const session = await getCurrentSession();
  return <SeriesLibrary accountProfile={session?.profile ?? "nicolas"} canChooseProfile={session?.role === "admin"} />;
}
