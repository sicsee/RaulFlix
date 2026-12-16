import Link from "next/link";
import { ArrowLeft, Import } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { LetterboxdImport } from "@/components/letterboxd-import";

export const dynamic = "force-dynamic";

export default async function LetterboxdImportPage() {
  const session = await getCurrentSession();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/settings" className="inline-flex items-center gap-2 text-sm text-white/55 hover:text-white"><ArrowLeft size={16} /> Configurações</Link>
      <header>
        <p className="section-kicker inline-flex items-center gap-2"><Import size={14} /> Letterboxd</p>
        <h1 className="font-display mt-3 text-3xl font-bold">Importar diário</h1>
        <p className="mt-2 text-sm leading-relaxed text-white/55">Importe os filmes e as datas em que foram assistidos. Notas, reviews, favoritos e listas do arquivo não serão importados.</p>
      </header>
      <LetterboxdImport accountProfile={session?.profile ?? "nicolas"} canChooseProfile={session?.role === "admin"} />
    </div>
  );
}
