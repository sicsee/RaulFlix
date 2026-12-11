import "server-only";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";

export async function listTags() {
  return prisma.tag.findMany({ orderBy: { name: "asc" } });
}

export async function createTag(name: string, color?: string | null) {
  const clean = name.trim();
  if (!clean) throw new Error("Tag name required");
  const slug = slugify(clean);
  return prisma.tag.upsert({
    where: { slug },
    update: { name: clean, ...(color ? { color } : {}) },
    create: { name: clean, slug, color: color || "#64748b" },
  });
}
