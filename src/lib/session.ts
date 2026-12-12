import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/constants";

const encoder = new TextEncoder();

type SessionPayload = {
  sub: "raulflix";
  profile: "nicolas" | "ester";
  role: "admin" | "profile";
  iat: number;
  exp: number;
};

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV !== "production") return "dev-insecure-raulflix-secret-change-me";
    throw new Error("AUTH_SECRET_MISSING");
  }
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return new Uint8Array(Buffer.from(padded, "base64"));
}

async function hmacSha256(data: string, secret: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return new Uint8Array(signature);
}

function safeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function createSessionToken(profile: "nicolas" | "ester" = "nicolas"): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: "raulflix",
    profile,
    role: profile === "nicolas" ? "admin" : "profile",
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const sig = await hmacSha256(payloadB64, getSecret());
  return `${payloadB64}.${toBase64Url(sig)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = await hmacSha256(payloadB64, getSecret());
    const providedSig = fromBase64Url(sigB64);
    if (!safeEqual(expectedSig, providedSig)) return null;

    const payload = JSON.parse(Buffer.from(fromBase64Url(payloadB64)).toString("utf8")) as SessionPayload;
    if (payload?.sub !== "raulflix") return null;
    // Existing cookies were created before account separation and belong to Nicolas.
    if (payload.profile === undefined) payload.profile = "nicolas";
    if (payload.profile !== "nicolas" && payload.profile !== "ester") return null;
    payload.role = payload.profile === "nicolas" ? "admin" : "profile";
    if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0]?.trim() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function sessionCookieOptions(secure?: boolean) {
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: secure ?? process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function clearSessionCookieOptions(secure?: boolean) {
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: secure ?? process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}

export async function isAuthenticatedCookieValue(cookieValue: string | undefined | null): Promise<boolean> {
  const session = await verifySessionToken(cookieValue);
  return Boolean(session);
}
