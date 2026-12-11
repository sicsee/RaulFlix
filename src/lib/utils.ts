import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function normalizeLocale(locale: string | undefined): "pt-BR" | "en" {
  return locale === "en" ? "en" : "pt-BR";
}

export function formatDate(
  date: Date | string | null | undefined,
  locale: "pt-BR" | "pt" | "en" = "pt-BR",
) {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat(normalizeLocale(locale), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateShort(
  date: Date | string | null | undefined,
  locale: "pt-BR" | "pt" | "en" = "pt-BR",
) {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat(normalizeLocale(locale), {
    day: "2-digit",
    month: "short",
  }).format(d);
}

export function formatRuntime(minutes: number | null | undefined, locale: "pt-BR" | "pt" | "en" = "pt-BR") {
  if (!minutes || minutes <= 0) return "-";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === "en") {
    if (h <= 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  }
  if (h <= 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

export function parseRatingInput(raw: string): number | null {
  const v = raw.trim().replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  if (n < 0 || n > 10) return null;
  return Math.round(n * 10) / 10;
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function safeDecodeURIComponent(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function formatNumber(n: number, locale: "pt-BR" | "en" = "pt-BR") {
  return new Intl.NumberFormat(locale).format(n);
}

export function ratingToStars(rating: number | null | undefined) {
  if (rating === null || rating === undefined) return 0;
  return clamp(rating / 2, 0, 5);
}

export function displayRating(rating: unknown) {
  if (rating === null || rating === undefined) return "";
  const n = typeof rating === "number" ? rating : Number(rating);
  if (!Number.isNaN(n) && Number.isFinite(n)) {
    // show .0 only when integer? keep one decimal when needed
    return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
  }
  return String(rating);
}

export function formatRating(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "—";
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

export function formatAvgRating(value: unknown): string {
  const n = ratingToNumber(value);
  if (n === null) return "—";
  return n.toFixed(1).replace(/\.0$/, "");
}

export function ratingToNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const raw = String(value).trim().replace(",", ".");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function clampRating(value: unknown): number | null {
  const n = ratingToNumber(value);
  if (n === null) return null;
  const clamped = Math.min(10, Math.max(0, n));
  return Math.round(clamped * 10) / 10;
}

export function getInitials(name: string) {
  return initials(name);
}

export function getAvatarGradient(seed: string) {
  const palettes = [
    "from-[#7c3aed] to-[#db2777]",
    "from-[#2563eb] to-[#06b6d4]",
    "from-[#059669] to-[#84cc16]",
    "from-[#ea580c] to-[#f59e0b]",
    "from-[#e11d48] to-[#f97316]",
    "from-[#4f46e5] to-[#9333ea]",
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return palettes[hash % palettes.length];
}

export function ratingColor(value: unknown): string {
  if (value === null || value === undefined || value === "") return "text-white/30";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "text-white/30";
  if (n >= 8) return "text-emerald-400";
  if (n >= 6) return "text-amber-300";
  if (n >= 4) return "text-orange-400";
  return "text-rose-400";
}

export function ratingRingColor(value: unknown): string {
  if (value === null || value === undefined || value === "") return "ring-white/10";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "ring-white/10";
  if (n >= 8) return "ring-emerald-400/40";
  if (n >= 6) return "ring-amber-300/40";
  if (n >= 4) return "ring-orange-400/40";
  return "ring-rose-400/40";
}

export function ratingTone(value: unknown): "great" | "good" | "ok" | "bad" | "none" {
  if (value === null || value === undefined || value === "") return "none";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "none";
  if (n >= 8) return "great";
  if (n >= 6.5) return "good";
  if (n >= 5) return "ok";
  return "bad";
}

export function ratingRing(value: unknown): string {
  const tone = ratingTone(value);
  switch (tone) {
    case "great":
      return "ring-emerald-400/35 bg-emerald-400/[0.06]";
    case "good":
      return "ring-[#e6b15c]/35 bg-[#e6b15c]/[0.06]";
    case "ok":
      return "ring-amber-400/35 bg-amber-400/[0.06]";
    case "bad":
      return "ring-rose-400/35 bg-rose-400/[0.06]";
    default:
      return "ring-white/10 bg-white/[0.03]";
  }
}

export function profileAccent(slug: string): string {
  return slug === "ester" ? "#d4a06a" : "#6ea8d8";
}

export function profileAccentSoft(slug: string): string {
  return slug === "ester" ? "rgba(212,160,106,0.14)" : "rgba(110,168,216,0.14)";
}

