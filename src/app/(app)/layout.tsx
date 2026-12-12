import { AppShell } from "@/components/app-shell";
import { getI18n } from "@/lib/locale";
import { getProfileAssetFlags, listProfiles } from "@/server/profiles";
import { getCurrentSession } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [{ t, locale }, profiles, imageFlags, session] = await Promise.all([getI18n(), listProfiles(), getProfileAssetFlags(), getCurrentSession()]);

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
      accountProfile={session?.profile ?? "nicolas"}
      isAdmin={session?.role === "admin"}
    >
      {children}
    </AppShell>
  );
}
