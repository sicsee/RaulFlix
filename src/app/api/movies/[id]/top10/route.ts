import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { addToTop10, removeFromTop10, reorderTop10 } from "@/server/top10";
import { prisma } from "@/lib/db";

async function requireSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return isAuthenticatedCookieValue(token);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await requireSession())) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { id: movieId } = await context.params;
  try {
    const body = (await request.json().catch(() => ({}))) as { profileSlug?: string };
    const profile = await prisma.profile.findUnique({ where: { slug: String(body.profileSlug || "") } });
    if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
    if (!(await canEditProfileCookieValue(token, profile.slug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    await addToTop10(profile.id, movieId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await requireSession())) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { id: movieId } = await context.params;
  const slug = request.nextUrl.searchParams.get("profile");
  if (slug !== "nicolas" && slug !== "ester") {
    return NextResponse.json({ error: "INVALID_PROFILE" }, { status: 400 });
  }
  if (!(await canEditProfileCookieValue(token, slug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    const profile = await prisma.profile.findUnique({ where: { slug } });
    if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
    await removeFromTop10(profile.id, movieId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await requireSession())) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { id: movieId } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { profileSlug?: string; orderedIds?: string[] };
  if (body.profileSlug !== "nicolas" && body.profileSlug !== "ester") {
    return NextResponse.json({ error: "INVALID_PROFILE" }, { status: 400 });
  }
  if (!(await canEditProfileCookieValue(token, body.profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  if (!Array.isArray(body.orderedIds) || !body.orderedIds.includes(movieId)) {
    return NextResponse.json({ error: "INVALID_ORDER" }, { status: 400 });
  }
  try {
    const profile = await prisma.profile.findUnique({ where: { slug: body.profileSlug } });
    if (!profile) return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 404 });
    await reorderTop10(profile.id, body.orderedIds);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
