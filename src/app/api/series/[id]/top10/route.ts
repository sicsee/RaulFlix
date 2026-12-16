import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, verifySessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";

async function authorize(request: NextRequest, profileSlug: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) return { error: NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) };
  if (profileSlug !== "nicolas" && profileSlug !== "ester") return { error: NextResponse.json({ error: "INVALID_PROFILE" }, { status: 400 }) };
  if (!(await canEditProfileCookieValue(token, profileSlug))) return { error: NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }) };
  return { profileSlug };
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profileSlug = request.nextUrl.searchParams.get("profile") || "";
  const auth = await authorize(request, profileSlug);
  if (auth.error) return auth.error;
  const profile = await prisma.profile.findUnique({ where: { slug: auth.profileSlug } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  const existing = await prisma.seriesTop10Item.findUnique({ where: { profileId_seriesId: { profileId: profile.id, seriesId: id } } });
  if (existing) return NextResponse.json({ item: existing });
  const count = await prisma.seriesTop10Item.count({ where: { profileId: profile.id } });
  if (count >= 10) return NextResponse.json({ error: "TOP10_LIMIT" }, { status: 409 });
  const item = await prisma.seriesTop10Item.create({ data: { profileId: profile.id, seriesId: id, rank: count + 1 } });
  return NextResponse.json({ item });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profileSlug = request.nextUrl.searchParams.get("profile") || "";
  const auth = await authorize(request, profileSlug);
  if (auth.error) return auth.error;
  const profile = await prisma.profile.findUnique({ where: { slug: auth.profileSlug } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  await prisma.$transaction(async (tx) => {
    await tx.seriesTop10Item.deleteMany({ where: { profileId: profile.id, seriesId: id } });
    const rest = await tx.seriesTop10Item.findMany({ where: { profileId: profile.id }, orderBy: { rank: "asc" } });
    for (const [index, item] of rest.entries()) await tx.seriesTop10Item.update({ where: { id: item.id }, data: { rank: -(index + 1) } });
    for (const [index, item] of rest.entries()) await tx.seriesTop10Item.update({ where: { id: item.id }, data: { rank: index + 1 } });
  });
  return NextResponse.json({ ok: true });
}
