import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { verifySessionToken } from "@/lib/session";
import { cookies } from "next/headers";

export {
  createSessionToken,
  verifySessionToken,
  sessionCookieOptions,
  clearSessionCookieOptions,
  isAuthenticatedCookieValue,
} from "@/lib/session";

function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const aBuf = Buffer.from(a, "hex");
  const bBuf = Buffer.from(b, "hex");
  if (aBuf.length === 0 || bBuf.length === 0 || aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export function getConfiguredPasswordHash(): string | null {
  const hash = process.env.APP_PASSWORD_SHA256?.trim().toLowerCase() || null;
  if (hash && /^[a-f0-9]{64}$/.test(hash)) return hash;

  const plain = process.env.APP_PASSWORD;
  if (plain && plain.length > 0) {
    return sha256(plain);
  }
  return null;
}

export function verifyPassword(password: string, profile: "nicolas" | "ester" = "nicolas"): boolean {
  if (profile === "ester") {
    const configured = process.env.ESTER_PASSWORD;
    if (!configured) throw new Error("ESTER_PASSWORD_NOT_CONFIGURED");
    return safeEqualHex(sha256(password), sha256(configured));
  }
  const configured = getConfiguredPasswordHash();
  if (!configured) {
    throw new Error("APP_PASSWORD_NOT_CONFIGURED");
  }
  const candidate = sha256(password);
  return safeEqualHex(candidate, configured);
}

export function canEditProfile(session: { profile?: "nicolas" | "ester"; role?: string } | null, profileSlug: string): boolean {
  return Boolean(session && (session.role === "admin" || session.profile === profileSlug));
}

export function isAdminSession(session: { role?: string } | null): boolean {
  return session?.role === "admin";
}

export async function canEditProfileCookieValue(cookieValue: string | null | undefined, profileSlug: string): Promise<boolean> {
  return canEditProfile(await verifySessionToken(cookieValue), profileSlug);
}

export async function isAdminCookieValue(cookieValue: string | null | undefined): Promise<boolean> {
  return isAdminSession(await verifySessionToken(cookieValue));
}

export async function getCurrentSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function isHttpsRequest(request: { headers: Headers; nextUrl: { protocol: string } }): boolean {
  // Prefer explicit proxy headers when present. For local/LAN plain HTTP access
  // there is usually no forwarded proto and nextUrl.protocol is "http:", which
  // correctly keeps secure cookies disabled (required for mobile browsers on LAN).
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    const first = forwardedProto.split(",")[0]?.trim().toLowerCase();
    if (first === "https") return true;
    if (first === "http") return false;
    // Unexpected value: fall through to other signals.
  }

  const forwardedSsl = request.headers.get("x-forwarded-ssl");
  if (forwardedSsl) {
    return forwardedSsl.trim().toLowerCase() === "on";
  }

  return request.nextUrl.protocol === "https:";
}

export async function getDefaultProfile() {
  const profile = await prisma.profile.findFirst({
    where: { isOwner: true },
    orderBy: { createdAt: "asc" },
  });
  if (profile) return profile;
  return prisma.profile.findFirst({ orderBy: { createdAt: "asc" } });
}

export async function getOwnerProfile() {
  return prisma.profile.findFirst({
    where: { isOwner: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function getAllProfiles() {
  return prisma.profile.findMany({
    orderBy: [{ isOwner: "desc" }, { createdAt: "asc" }],
  });
}

export async function getProfileBySlug(slug: string) {
  return prisma.profile.findUnique({ where: { slug } });
}

export async function ensureDefaultProfile() {
  const existing = await getDefaultProfile();
  if (existing) return existing;
  return prisma.profile.create({
    data: {
      slug: "raul",
      displayName: "Raul",
      themeColor: "#e50914",
      isOwner: true,
    },
  });
}

export async function ensureDefaultProfiles() {
  const existing = await prisma.profile.findMany();
  if (existing.length > 0) return existing;

  const defaults = [
    { slug: "raul", displayName: "Raul", themeColor: "#e50914", isOwner: true },
    { slug: "polly", displayName: "Polly", themeColor: "#ec4899", isOwner: false },
  ];

  const results = [];
  for (const d of defaults) {
    const profile = await prisma.profile.create({
      data: {
        slug: d.slug,
        displayName: d.displayName,
        themeColor: d.themeColor,
        isOwner: d.isOwner,
      },
    });
    results.push(profile);
  }
  return results;
}
