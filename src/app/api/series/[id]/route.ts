import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, verifySessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { z } from "zod";

const schema = z.object({ profile: z.enum(["nicolas", "ester"]), status: z.enum(["WATCHED", "WATCHLIST"]).optional(), rating: z.number().min(0).max(10).nullable().optional(), watchedDate: z.string().nullable().optional(), reviewShort: z.string().max(280).nullable().optional(), isFavorite: z.boolean().optional() });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  if (!(await canEditProfileCookieValue(token, body.data.profile))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const { id } = await params;
  const profile = await prisma.profile.findUnique({ where: { slug: body.data.profile } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  const entry = await prisma.seriesEntry.upsert({
    where: { seriesId_profileId: { seriesId: id, profileId: profile.id } },
    update: {
      ...(body.data.status !== undefined ? { status: body.data.status } : {}),
      ...(body.data.rating !== undefined ? { rating: body.data.rating } : {}),
      ...(body.data.watchedDate !== undefined ? { watchedDate: body.data.watchedDate ? new Date(body.data.watchedDate) : null } : {}),
      ...(body.data.reviewShort !== undefined ? { reviewShort: body.data.reviewShort } : {}),
      ...(body.data.isFavorite !== undefined ? { isFavorite: body.data.isFavorite } : {}),
    },
    create: { seriesId: id, profileId: profile.id, status: body.data.status ?? "WATCHLIST", rating: body.data.rating ?? null, watchedDate: body.data.watchedDate ? new Date(body.data.watchedDate) : null, reviewShort: body.data.reviewShort ?? null, isFavorite: body.data.isFavorite ?? false },
  });
  return NextResponse.json({ entry });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const profileSlug = request.nextUrl.searchParams.get("profile");
  if (profileSlug !== "nicolas" && profileSlug !== "ester") return NextResponse.json({ error: "INVALID_PROFILE" }, { status: 400 });
  if (!(await canEditProfileCookieValue(token, profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const { id } = await params;
  const profile = await prisma.profile.findUnique({ where: { slug: profileSlug } });
  if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
  await prisma.seriesEntry.deleteMany({ where: { seriesId: id, profileId: profile.id } });
  return NextResponse.json({ ok: true });
}
