import { getI18n } from "@/lib/locale";
import { SettingsPanel } from "@/components/settings-panel";
import { headers } from "next/headers";
import { getCurrentSession } from "@/lib/auth";
import Link from "next/link";
import { Import } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { t, locale } = await getI18n();
  const h = await headers();
  const session = await getCurrentSession();
  const userAgentHint = h.get("user-agent") ?? "";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">
          {t.nav.settings}
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight">{t.settings.title}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">{t.settings.subtitle}</p>
      </div>
      <SettingsPanel locale={locale} dict={t} userAgentHint={userAgentHint} accountProfile={session?.profile ?? "nicolas"} />
      <Link href="/settings/import" className="panel flex items-center gap-3 p-4 text-sm font-medium transition hover:border-[var(--accent)]/40">
        <Import className="h-5 w-5 text-[var(--accent)]" />
        {locale === "pt" ? "Importar histórico do Letterboxd" : "Import Letterboxd diary"}
      </Link>
    </div>
  );
}
