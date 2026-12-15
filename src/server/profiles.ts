import "server-only";
import { prisma } from "@/lib/db";
import { ensureDefaultProfiles } from "@/lib/auth";

export async function getProfileBySlug(slug: string) {
  await ensureDefaultProfiles();
  return prisma.profile.findUnique({ where: { slug } });
}

export async function listProfiles() {
  await ensureDefaultProfiles();
  return prisma.profile.findMany({ orderBy: { slug: "asc" } });
}

export async function getDashboardProfiles() {
  const [profiles, flags] = await Promise.all([
    prisma.profile.findMany({
      orderBy: { slug: "asc" },
      select: { slug: true, displayName: true, themeColor: true, avatarUrl: true, bio: true, updatedAt: true },
    }),
    getProfileAssetFlags(),
  ]);

  return profiles.map((profile) => ({
    slug: profile.slug,
    name: profile.displayName,
    color: profile.themeColor,
    bio: profile.bio,
    avatarUrl: flags.get(profile.slug)?.hasAvatar
      ? `/api/profiles/${profile.slug}/image?asset=avatar&v=${profile.updatedAt.getTime()}`
      : profile.avatarUrl,
  }));
}

export async function getProfileAssetFlags(slug?: string) {
  const rows = slug
    ? await prisma.$queryRaw<Array<{ slug: string; hasAvatar: boolean }>>`
        SELECT "slug", "avatarData" IS NOT NULL AS "hasAvatar"
        FROM "profiles" WHERE "slug" = ${slug}
      `
    : await prisma.$queryRaw<Array<{ slug: string; hasAvatar: boolean }>>`
        SELECT "slug", "avatarData" IS NOT NULL AS "hasAvatar"
        FROM "profiles"
      `;
  return new Map(rows.map((row) => [row.slug, { hasAvatar: row.hasAvatar }]));
}

export async function getProfileImage(slug: string) {
  await ensureDefaultProfiles();
  const rows = await prisma.$queryRaw<Array<{ image: Uint8Array | null }>>`
    SELECT "avatarData" AS "image" FROM "profiles" WHERE "slug" = ${slug}
  `;
  return rows[0]?.image ?? null;
}

export function isProxyableAvatarUrl(value: string | null | undefined) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "i.pinimg.com" && !url.username && !url.password && !url.port && /\.(jpe?g|png|webp|avif)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export async function updateProfile(
  slug: string,
  data: {
    displayName?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    avatarData?: Uint8Array | null;
  },
) {
  await ensureDefaultProfiles();
  const scalarData = {
    ...(data.displayName !== undefined ? { displayName: data.displayName.trim() || slug } : {}),
    ...(data.bio !== undefined ? { bio: data.bio?.trim() || null } : {}),
    ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl?.trim() || null } : {}),
  };
  if (Object.keys(scalarData).length > 0) {
    await prisma.profile.update({ where: { slug }, data: scalarData });
  }
  if (data.avatarData !== undefined) {
    await prisma.$executeRaw`UPDATE "profiles" SET "avatarData" = ${data.avatarData}, "updatedAt" = CURRENT_TIMESTAMP WHERE "slug" = ${slug}`;
  }
  return getProfileBySlug(slug);
}
