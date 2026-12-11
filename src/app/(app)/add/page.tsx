import { getI18n } from "@/lib/locale";
import { listTags } from "@/server/tags";
import { AddMovieFlow } from "@/components/add-movie-flow";

export const dynamic = "force-dynamic";

export default async function AddPage() {
  const [{ locale, dict }, tags] = await Promise.all([getI18n(), listTags()]);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[#F5C518]/90 tracking-wide uppercase">{dict.nav.add}</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight text-white">{dict.add_flow.title}</h1>
        <p className="mt-2 text-[#A1A1AA]">{dict.add_flow.subtitle}</p>
      </div>
      <AddMovieFlow
        initialTags={tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug }))}
        locale={locale}
      />
    </div>
  );
}
