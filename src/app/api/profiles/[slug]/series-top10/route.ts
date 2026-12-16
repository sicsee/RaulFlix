import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";

type Context = { params: Promise<{ slug: string }> };
export async function PUT(request: NextRequest, context: Context) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isAuthenticatedCookieValue(token))) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { slug } = await context.params;
  if (!(await canEditProfileCookieValue(token, slug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const profile = await prisma.profile.findUnique({ where: { slug } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  const body = await request.json().catch(() => ({})) as { seriesIds?: unknown };
  if (!Array.isArray(body.seriesIds)) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  const ids = [...new Set(body.seriesIds.filter((id): id is string => typeof id === "string"))];
  if (ids.length > 10) return NextResponse.json({ error: "TOP10_LIMIT" }, { status: 400 });
  const valid = await prisma.tvSeries.findMany({ where: { id: { in: ids } }, select: { id: true } });
  if (valid.length !== ids.length) return NextResponse.json({ error: "SERIES_NOT_FOUND" }, { status: 404 });
  await prisma.$transaction(async (tx) => {
    await tx.seriesTop10Item.deleteMany({ where: { profileId: profile.id } });
    if (ids.length) await tx.seriesTop10Item.createMany({ data: ids.map((seriesId, index) => ({ profileId: profile.id, seriesId, rank: index + 1 })) });
  });
  return NextResponse.json({ ok: true });
}
