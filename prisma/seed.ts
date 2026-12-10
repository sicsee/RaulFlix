import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const profiles = [
  {
    slug: "nicolas",
    displayName: "Nicolas",
    bio: "Perfil do Nicolas",
  },
  {
    slug: "ester",
    displayName: "Ester",
    bio: "Perfil da Ester",
  },
] as const;

const tags = [
  { name: "Comfort movie", slug: "comfort-movie", color: "#f59e0b" },
  { name: "Chorei", slug: "chorei", color: "#60a5fa" },
  { name: "Filme de domingo", slug: "filme-de-domingo", color: "#34d399" },
  { name: "Rever", slug: "rever", color: "#a78bfa" },
  { name: "Com a Ester", slug: "com-a-ester", color: "#fb7185" },
  { name: "Com o Nicolas", slug: "com-o-nicolas", color: "#22d3ee" },
] as const;

async function main() {
  for (const profile of profiles) {
    await prisma.profile.upsert({
      where: { slug: profile.slug },
      update: {
        displayName: profile.displayName,
        bio: profile.bio,
      },
      create: profile,
    });
  }

  for (const tag of tags) {
    await prisma.tag.upsert({
      where: { slug: tag.slug },
      update: {
        name: tag.name,
        color: tag.color,
      },
      create: tag,
    });
  }

  console.log("Seed concluído: perfis e tags base garantidos.");
}

main()
  .catch((error) => {
    console.error("Erro no seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
