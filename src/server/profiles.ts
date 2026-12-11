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

export async function updateProfile(
  slug: string,
  data: { displayName?: string; bio?: string | null; avatarUrl?: string | null; bannerUrl?: string | null },
) {
  await ensureDefaultProfiles();
  return prisma.profile.update({
    where: { slug },
    data: {
      ...(data.displayName !== undefined ? { displayName: data.displayName.trim() || slug } : {}),
      ...(data.bio !== undefined ? { bio: data.bio?.trim() || null } : {}),
      ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl?.trim() || null } : {}),
      ...(data.bannerUrl !== undefined ? { bannerUrl: data.bannerUrl?.trim() || null } : {}),
    },
  });
}
