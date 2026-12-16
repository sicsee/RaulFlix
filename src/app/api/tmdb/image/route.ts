import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";

const SIZES = new Set(["w185", "w342", "w500", "w780", "w1280", "original"]);

export async function GET(request: NextRequest) {
  if (!(await getCurrentSession())) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const path = request.nextUrl.searchParams.get("path") ?? "";
  const size = request.nextUrl.searchParams.get("size") ?? "w1280";
  if (!SIZES.has(size) || !/^\/[A-Za-z0-9]+\.(jpg|jpeg|png|webp)$/i.test(path)) {
    return NextResponse.json({ error: "INVALID_IMAGE" }, { status: 400 });
  }

  try {
    const response = await fetch(`https://image.tmdb.org/t/p/${size}${path}`, { next: { revalidate: 86400 } });
    if (!response.ok) return NextResponse.json({ error: "IMAGE_NOT_FOUND" }, { status: 404 });
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) return NextResponse.json({ error: "INVALID_IMAGE" }, { status: 502 });
    return new Response(response.body, {
      headers: { "Content-Type": contentType, "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return NextResponse.json({ error: "IMAGE_UNAVAILABLE" }, { status: 502 });
  }
}
