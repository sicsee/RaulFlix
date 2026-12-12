import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEditProfileCookieValue, isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { setWatchlist } from "@/server/movies";
import { prisma } from "@/lib/db";

function normalizeProfileSlug(value: unknown): "nicolas" | "ester" | null {
  const v = String(value ?? "").trim().toLowerCase();
  return v === "nicolas" || v === "ester" ? v : null;
}

async function resolveProfileSlug(request: NextRequest, body: Record<string, unknown>): Promise<"nicolas" | "ester" | null> {
  const fromBody = normalizeProfileSlug(body.profileSlug ?? body.profile ?? body.profileId);
  if (fromBody) return fromBody;

  const url = new URL(request.url);
  const fromQuery = normalizeProfileSlug(url.searchParams.get("profileSlug") ?? url.searchParams.get("profile") ?? url.searchParams.get("profileId"));
  if (fromQuery) return fromQuery;

  // Accept profileId as actual DB id as a fallback
  const rawId = String(body.profileId ?? url.searchParams.get("profileId") ?? "").trim();
  if (rawId && rawId !== "nicolas" && rawId !== "ester") {
    const p = await prisma.profile.findUnique({ where: { id: rawId }, select: { slug: true } });
    return normalizeProfileSlug(p?.slug);
  }

  return null;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  try {
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const profileSlug = await resolveProfileSlug(request, body);
    if (!profileSlug) return NextResponse.json({ error: "PROFILE_REQUIRED" }, { status: 400 });
    if (!(await canEditProfileCookieValue(token, profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

    const inWatchlist = typeof body.inWatchlist === "boolean" ? body.inWatchlist : (typeof body.active === "boolean" ? body.active : true);
    await setWatchlist(id, profileSlug, inWatchlist);
    return NextResponse.json({ ok: true, inWatchlist });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const profileSlug = await resolveProfileSlug(request, body);
    if (!profileSlug) return NextResponse.json({ error: "PROFILE_REQUIRED" }, { status: 400 });
    if (!(await canEditProfileCookieValue(token, profileSlug))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

    await setWatchlist(id, profileSlug, false);
    return NextResponse.json({ ok: true, inWatchlist: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
