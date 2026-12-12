import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAdminCookieValue, isAuthenticatedCookieValue } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { createTag, listTags } from "@/server/tags";

export async function GET() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const tags = await listTags();
  return NextResponse.json({ tags });
}

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await isAuthenticatedCookieValue(token);
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  if (!(await isAdminCookieValue(token))) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    const body = (await request.json()) as { name?: string; color?: string | null };
    const tag = await createTag(body.name || "", body.color);
    return NextResponse.json({ tag }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "INVALID_TAG";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
