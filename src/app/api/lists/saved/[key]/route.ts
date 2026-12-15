import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { getCuratedListDefinition } from "@/lib/movie-lists";
import { prisma } from "@/lib/db";

type Context = { params: Promise<{ key: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isAuthenticatedCookieValue(token))) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { key } = await params;
  if (!getCuratedListDefinition(key)) return NextResponse.json({ error: "LIST_NOT_FOUND" }, { status: 404 });

  const body = await request.json().catch(() => ({})) as { profileSlug?: string };
  const profileSlug = body.profileSlug === "ester" ? "ester" : body.profileSlug === "nicolas" ? "nicolas" : null;
  if (!profileSlug) return NextResponse.json({ error: "PROFILE_REQUIRED" }, { status: 400 });
  if (!(await canEditProfileCookieValue(token, profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const profile = await prisma.profile.findUnique({ where: { slug: profileSlug }, select: { id: true } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  await prisma.savedCuratedList.upsert({
    where: { profileId_listKey: { profileId: profile.id, listKey: key } },
    create: { profileId: profile.id, listKey: key },
    update: {},
  });
  return NextResponse.json({ saved: true, key });
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isAuthenticatedCookieValue(token))) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { key } = await params;
  if (!getCuratedListDefinition(key)) return NextResponse.json({ error: "LIST_NOT_FOUND" }, { status: 404 });

  const body = await request.json().catch(() => ({})) as { profileSlug?: string };
  const profileSlug = body.profileSlug === "ester" ? "ester" : body.profileSlug === "nicolas" ? "nicolas" : null;
  if (!profileSlug) return NextResponse.json({ error: "PROFILE_REQUIRED" }, { status: 400 });
  if (!(await canEditProfileCookieValue(token, profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const profile = await prisma.profile.findUnique({ where: { slug: profileSlug }, select: { id: true } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  await prisma.savedCuratedList.deleteMany({ where: { profileId: profile.id, listKey: key } });
  return NextResponse.json({ saved: false, key });
}
