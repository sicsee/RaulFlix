import { AppShell } from "@/components/app-shell";
import { getI18n } from "@/lib/locale";
import { listProfiles } from "@/server/profiles";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [{ t, locale }, profiles] = await Promise.all([getI18n(), listProfiles()]);

  return (
    <AppShell
      locale={locale}
      dict={t}
      profiles={profiles.map((p) => ({
        slug: p.slug,
        name: p.displayName,
        avatarUrl: p.avatarUrl ?? null,
      }))}
    >
      {children}
    </AppShell>
  );
}
