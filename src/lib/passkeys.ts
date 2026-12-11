import "server-only";
import { cookies, headers } from "next/headers";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { prisma } from "@/lib/db";

const CHALLENGE_COOKIE = "raulflix_pk_chal";
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

type ChallengePayload = {
  challenge: string;
  type: "register" | "login";
  exp: number;
};

type StoredTransport =
  | "ble"
  | "cable"
  | "hybrid"
  | "internal"
  | "nfc"
  | "smart-card"
  | "usb";

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.SESSION_SECRET;
  if (!secret) throw new Error("AUTH_SECRET_MISSING");
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(str.length / 4) * 4, "=");
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function sign(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return toBase64Url(new Uint8Array(sig));
}

async function verifySigned(data: string, signature: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify("HMAC", key, fromBase64Url(signature), new TextEncoder().encode(data));
}

async function setChallenge(payload: ChallengePayload) {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await sign(body);
  const value = `${body}.${sig}`;
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? (h.get("origin")?.startsWith("https://") ? "https" : "http");
  const store = await cookies();
  store.set(CHALLENGE_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: proto === "https",
    path: "/",
    maxAge: Math.floor(CHALLENGE_TTL_MS / 1000),
  });
}

async function readChallenge(expectedType: "register" | "login"): Promise<string> {
  const store = await cookies();
  const raw = store.get(CHALLENGE_COOKIE)?.value;
  if (!raw) throw new Error("CHALLENGE_MISSING");
  const [body, sig] = raw.split(".");
  if (!body || !sig) throw new Error("CHALLENGE_INVALID");
  const ok = await verifySigned(body, sig);
  if (!ok) throw new Error("CHALLENGE_INVALID");
  const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as ChallengePayload;
  if (payload.type !== expectedType) throw new Error("CHALLENGE_TYPE_MISMATCH");
  if (payload.exp < Date.now()) throw new Error("CHALLENGE_EXPIRED");
  return payload.challenge;
}

async function clearChallenge() {
  const store = await cookies();
  store.delete(CHALLENGE_COOKIE);
}

function isIpAddress(host: string): boolean {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(":");
}

async function getRpConfig() {
  const h = await headers();
  const hostHeader = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0]!.trim();

  // WebAuthn is bound to an origin + RP ID. Deriving them from the request Host
  // breaks on mobile/LAN (IP addresses are not valid RP IDs) and behind proxies,
  // so an explicit HTTPS origin is preferred.
  const configured = process.env.WEBAUTHN_ORIGIN?.trim() || process.env.APP_URL?.trim();
  let origin: string;
  let rpID: string;

  if (configured) {
    let url: URL;
    try {
      url = new URL(configured);
    } catch {
      throw new Error("PASSKEY_ORIGIN_INVALID");
    }
    origin = url.origin;
    rpID = process.env.WEBAUTHN_RP_ID?.trim() || url.hostname;

    // Accessing by LAN IP while APP_URL points elsewhere (usually localhost)
    // produces options the browser will reject with an opaque SecurityError.
    if (isIpAddress(hostHeader.split(":")[0]!)) throw new Error("PASSKEY_REQUIRES_DOMAIN");
  } else {
    const originHeader = h.get("origin");
    const proto =
      h.get("x-forwarded-proto")?.split(",")[0]?.trim() ??
      (originHeader?.startsWith("https://") ? "https" : originHeader?.startsWith("http://") ? "http" : null) ??
      (hostHeader.includes("localhost") ? "http" : "https");
    origin = `${proto}://${hostHeader}`;
    rpID = hostHeader.split(":")[0]!;
  }

  if (isIpAddress(rpID)) throw new Error("PASSKEY_REQUIRES_DOMAIN");
  if (origin.startsWith("http://") && !/^localhost(:\d+)?$/.test(new URL(origin).host)) {
    throw new Error("PASSKEY_REQUIRES_HTTPS");
  }

  return { rpID, rpName: "RaulFlix", origin };
}

function parseTransports(value: string | null | undefined): StoredTransport[] | undefined {
  if (!value) return undefined;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return undefined;
    const filtered = parsed.filter((t): t is StoredTransport => typeof t === "string");
    return filtered.length > 0 ? filtered : undefined;
  } catch {
    return undefined;
  }
}

export async function createPasskeyRegistrationOptions() {
  const { rpID, rpName } = await getRpConfig();

  const existing = await prisma.passkeyCredential.findMany({
    select: { id: true, transports: true },
  });

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userName: "admin",
    userDisplayName: "RaulFlix Admin",
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({
      id: c.id,
      transports: parseTransports(c.transports),
    })),
    authenticatorSelection: {
      // Discoverable credentials are required for cross-device (hybrid) passkeys.
      residentKey: "required",
      userVerification: "preferred",
    },
  });

  // Let mobile browsers offer this device or a nearby/synced passkey.
  const withHints = { ...options, hints: ["client-device", "hybrid"] };
  await setChallenge({ challenge: options.challenge, type: "register", exp: Date.now() + CHALLENGE_TTL_MS });
  return withHints;
}

export async function verifyPasskeyRegistration(response: RegistrationResponseJSON, label?: string | null) {
  const { rpID, origin } = await getRpConfig();
  const expectedChallenge = await readChallenge("register");

  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
  });

  if (!verification.verified || !verification.registrationInfo) {
    throw new Error("PASSKEY_REGISTRATION_NOT_VERIFIED");
  }

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
  const transports = credential.transports ?? response.response.transports ?? [];

  await prisma.passkeyCredential.create({
    data: {
      id: credential.id,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
      transports: JSON.stringify(transports),
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      label: label?.trim() || null,
    },
  });

  await clearChallenge();
  return { verified: true as const };
}

export async function createPasskeyLoginOptions() {
  const { rpID } = await getRpConfig();
  const credentials = await prisma.passkeyCredential.findMany({
    select: { id: true, transports: true },
  });

  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials: credentials.map((cred) => ({
      id: cred.id,
      // Include hybrid so phones can use a passkey synced from another device
      // (iCloud Keychain / Google Password Manager) via QR + Bluetooth.
      transports: Array.from(
        new Set<StoredTransport>(["internal", "hybrid", ...(parseTransports(cred.transports) ?? [])]),
      ),
    })),
    userVerification: "preferred",
  });

  await setChallenge({ challenge: options.challenge, type: "login", exp: Date.now() + CHALLENGE_TTL_MS });
  return { ...options, hints: ["client-device", "hybrid"] };
}

export async function verifyPasskeyLogin(response: AuthenticationResponseJSON) {
  const { rpID, origin } = await getRpConfig();
  const expectedChallenge = await readChallenge("login");

  const existing = await prisma.passkeyCredential.findUnique({
    where: { id: response.id },
  });
  if (!existing) {
    throw new Error("PASSKEY_NOT_FOUND");
  }

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
    credential: {
      id: existing.id,
      publicKey: Buffer.from(existing.publicKey, "base64url"),
      counter: existing.counter,
      transports: parseTransports(existing.transports),
    },
  });

  if (!verification.verified || !verification.authenticationInfo) {
    throw new Error("PASSKEY_LOGIN_NOT_VERIFIED");
  }

  const { authenticationInfo } = verification;
  await prisma.passkeyCredential.update({
    where: { id: existing.id },
    data: {
      counter: authenticationInfo.newCounter,
      lastUsedAt: new Date(),
      backedUp: authenticationInfo.credentialBackedUp,
      deviceType: authenticationInfo.credentialDeviceType,
    },
  });

  await clearChallenge();
  return { verified: true as const, credentialId: existing.id };
}

export const createPasskeyAuthenticationOptions = createPasskeyLoginOptions;
export const verifyPasskeyAuthentication = verifyPasskeyLogin;

export async function listPasskeys() {
  const rows = await prisma.passkeyCredential.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      label: true,
      deviceType: true,
      backedUp: true,
      createdAt: true,
      lastUsedAt: true,
    },
  });
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    deviceType: row.deviceType,
    backedUp: row.backedUp,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
  }));
}

export async function deletePasskey(id: string) {
  await prisma.passkeyCredential.deleteMany({ where: { id } });
  return { ok: true as const };
}

export async function hasPasskeys(): Promise<boolean> {
  const count = await prisma.passkeyCredential.count();
  return count > 0;
}
