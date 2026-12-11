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

export async function getProfileAssetFlags(slug?: string) {
  await ensureDefaultProfiles();
  const rows = slug
    ? await prisma.$queryRaw<Array<{ slug: string; hasAvatar: boolean; hasBanner: boolean }>>`
        SELECT "slug", "avatarData" IS NOT NULL AS "hasAvatar", "bannerData" IS NOT NULL AS "hasBanner"
        FROM "profiles" WHERE "slug" = ${slug}
      `
    : await prisma.$queryRaw<Array<{ slug: string; hasAvatar: boolean; hasBanner: boolean }>>`
        SELECT "slug", "avatarData" IS NOT NULL AS "hasAvatar", "bannerData" IS NOT NULL AS "hasBanner"
        FROM "profiles"
      `;
  return new Map(rows.map((row) => [row.slug, { hasAvatar: row.hasAvatar, hasBanner: row.hasBanner }]));
}

export async function getProfileImage(slug: string, asset: "avatar" | "banner") {
  await ensureDefaultProfiles();
  const rows = asset === "avatar"
    ? await prisma.$queryRaw<Array<{ image: Uint8Array | null }>>`
        SELECT "avatarData" AS "image" FROM "profiles" WHERE "slug" = ${slug}
      `
    : await prisma.$queryRaw<Array<{ image: Uint8Array | null }>>`
        SELECT "bannerData" AS "image" FROM "profiles" WHERE "slug" = ${slug}
      `;
  return rows[0]?.image ?? null;
}

export async function updateProfile(
  slug: string,
  data: {
    displayName?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    avatarData?: Uint8Array | null;
    bannerUrl?: string | null;
    bannerData?: Uint8Array | null;
  },
) {
  await ensureDefaultProfiles();
  const scalarData = {
    ...(data.displayName !== undefined ? { displayName: data.displayName.trim() || slug } : {}),
    ...(data.bio !== undefined ? { bio: data.bio?.trim() || null } : {}),
    ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl?.trim() || null } : {}),
    ...(data.bannerUrl !== undefined ? { bannerUrl: data.bannerUrl?.trim() || null } : {}),
  };
  if (Object.keys(scalarData).length > 0) {
    await prisma.profile.update({ where: { slug }, data: scalarData });
  }
  if (data.avatarData !== undefined) {
    await prisma.$executeRaw`UPDATE "profiles" SET "avatarData" = ${data.avatarData}, "updatedAt" = CURRENT_TIMESTAMP WHERE "slug" = ${slug}`;
  }
  if (data.bannerData !== undefined) {
    await prisma.$executeRaw`UPDATE "profiles" SET "bannerData" = ${data.bannerData}, "updatedAt" = CURRENT_TIMESTAMP WHERE "slug" = ${slug}`;
  }
  return getProfileBySlug(slug);
}
