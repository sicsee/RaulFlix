import { getI18n } from "@/lib/locale";
import { AddMovieFlow } from "@/components/add-movie-flow";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AddPage({ searchParams }: Props) {
  const [params, { locale, dict }, session] = await Promise.all([searchParams, getI18n(), getCurrentSession()]);
  const initialStatus = firstParam(params.status) === "WATCHLIST" ? "WATCHLIST" : "WATCHED";
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[#F5C518]/90 tracking-wide uppercase">{dict.nav.add}</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight text-white">{dict.add_flow.title}</h1>
        <p className="mt-2 text-[#A1A1AA]">{dict.add_flow.subtitle}</p>
      </div>
      <AddMovieFlow
        locale={locale}
        initialStatus={initialStatus}
        accountProfile={session?.profile ?? "nicolas"}
        isAdmin={session?.role === "admin"}
      />
    </div>
  );
}
