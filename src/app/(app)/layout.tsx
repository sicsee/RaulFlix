import { AppShell } from "@/components/app-shell";
import { getI18n } from "@/lib/locale";
import { getProfileAssetFlags, listProfiles } from "@/server/profiles";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [{ t, locale }, profiles, imageFlags] = await Promise.all([getI18n(), listProfiles(), getProfileAssetFlags()]);

  return (
    <AppShell
      locale={locale}
      dict={t}
      profiles={profiles.map((p) => ({
        slug: p.slug,
        name: p.displayName,
        avatarUrl: imageFlags.get(p.slug)?.hasAvatar
          ? `/api/profiles/${p.slug}/image?asset=avatar&v=${p.updatedAt.getTime()}`
          : p.avatarUrl ?? null,
      }))}
    >
      {children}
    </AppShell>
  );
}
