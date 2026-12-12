import { getI18n } from "@/lib/locale";
import { SettingsPanel } from "@/components/settings-panel";
import { headers } from "next/headers";
import { getCurrentSession } from "@/lib/auth";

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
    </div>
  );
}
