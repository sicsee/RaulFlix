"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home,
  LogOut,
  Plus,
  Settings,
  User,
  Bookmark,
  Menu,
  X,
  Film,
  Search,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Dictionary, Locale } from "@/lib/i18n";
import { getUiSoundsEnabled, playUiSound, setUiSoundsEnabled } from "@/lib/ui-sounds";

type Profile = { name: string; slug: string; avatarUrl: string | null };

export function AppShell({
  children,
  locale,
  dict,
  profiles,
}: {
  children: React.ReactNode;
  locale: Locale;
  dict: Dictionary;
  profiles: Profile[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [soundsEnabled, setSoundsEnabled] = useState(false);
  const soundsLabel = locale === "pt" ? "Sons da interface" : "Interface sounds";

  const nav = [
    { href: "/", label: dict.nav.home, icon: Home, match: (p: string) => p === "/" },
    { href: "/movies", label: dict.nav.movies, icon: Film, match: (p: string) => p.startsWith("/movies") },
    { href: "/watchlist", label: dict.nav.watchlist, icon: Bookmark, match: (p: string) => p.startsWith("/watchlist") },
    { href: "/profiles/nicolas", label: "Nicolas", icon: User, match: (p: string) => p === "/profiles/nicolas" },
    { href: "/profiles/ester", label: "Ester", icon: User, match: (p: string) => p === "/profiles/ester" },
    { href: "/settings", label: dict.nav.settings, icon: Settings, match: (p: string) => p.startsWith("/settings") },
  ];

  const mobileNav = [
    { href: "/", label: dict.nav.home, icon: Home, match: (p: string) => p === "/" },
    { href: "/movies", label: dict.nav.movies, icon: Film, match: (p: string) => p.startsWith("/movies") },
    { href: "/add", label: dict.nav.addMovie, icon: Plus, match: (p: string) => p === "/add", accent: true },
    { href: "/watchlist", label: dict.nav.watchlist, icon: Bookmark, match: (p: string) => p.startsWith("/watchlist") },
    { href: "/settings", label: dict.nav.settings, icon: Settings, match: (p: string) => p.startsWith("/settings") },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    setSoundsEnabled(getUiSoundsEnabled());
  }, []);

  function toggleSounds() {
    const next = !soundsEnabled;
    setSoundsEnabled(next);
    setUiSoundsEnabled(next);
    if (next) playUiSound("success", true);
  }

  // lock scroll when drawer open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const nicolas = profiles.find((p) => p.slug === "nicolas");
  const ester = profiles.find((p) => p.slug === "ester");
  const currentLabel =
    nav.find((n) => n.match(pathname))?.label ||
    (pathname.startsWith("/profiles") ? dict.nav.profiles : "RaulFlix");

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-[260px] lg:flex-col lg:border-r lg:border-[var(--border)] lg:bg-[rgba(8,10,14,0.82)] lg:backdrop-blur-xl z-40">
        <div className="px-6 pt-7 pb-6">
          <Link href="/" className="group inline-flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="RaulFlix"
              width={88}
              height={88}
              priority
              className="h-[88px] w-[88px] object-contain"
            />
            <div className="leading-none">
              <span className="block font-display text-[22px] tracking-tight text-[var(--text)]">
                Raul<span className="text-[var(--accent)]">Flix</span>
              </span>
              <span className="mt-1 block text-[10px] font-semibold tracking-[0.22em] text-[var(--muted)] uppercase">
                Cinema log
              </span>
            </div>
          </Link>
        </div>

        <div className="px-4">
          <p className="px-3 mb-2 text-[10px] font-bold tracking-[0.2em] text-[var(--muted)] uppercase">
            Navegação
          </p>
          <nav className="flex flex-col gap-1">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              const profile = item.href.includes("nicolas") ? nicolas : item.href.includes("ester") ? ester : null;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-all duration-200",
                    active
                      ? "bg-white/[0.06] text-[var(--text)]"
                      : "text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/[0.04]",
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)]" />
                  )}
                  {profile ? (
                    <span
                      className={cn(
                        "inline-flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ring-1 transition-all",
                        profile.slug === "nicolas"
                          ? "bg-[var(--nicolas-soft)] text-[var(--nicolas)] ring-[rgba(124,184,255,0.25)]"
                          : "bg-[var(--ester-soft)] text-[var(--ester)] ring-[rgba(255,154,176,0.25)]",
                        active && "ring-2",
                      )}
                    >
                      {profile.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={profile.avatarUrl} alt="" className="h-full w-full rounded-full object-cover" />
                      ) : (
                        profile.name.slice(0, 1).toUpperCase()
                      )}
                    </span>
                  ) : (
                    <Icon
                      size={18}
                      strokeWidth={active ? 1.8 : 1.5}
                      className={cn("shrink-0 transition-colors", active ? "text-[var(--accent)]" : "text-current")}
                    />
                  )}
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-4 space-y-4">
          <Link
            href="/add"
            className="flex items-center justify-center gap-2.5 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[#140f07] shadow-[0_8px_24px_rgba(226,180,90,0.22)] transition-all hover:bg-[var(--accent-strong)] hover:-translate-y-px active:translate-y-0"
          >
            <Plus size={17} strokeWidth={2} />
            <span>{dict.nav.addMovie}</span>
          </Link>

          <button
            type="button"
            onClick={toggleSounds}
            aria-pressed={soundsEnabled}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white/[0.02] px-3 py-2.5 text-xs text-[var(--muted)] transition-colors hover:bg-white/[0.05] hover:text-[var(--text)]"
          >
            <span className="inline-flex items-center gap-2">
              {soundsEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              {soundsLabel}
            </span>
            <span>{soundsEnabled ? (locale === "pt" ? "Ativos" : "On") : (locale === "pt" ? "Desativados" : "Off")}</span>
          </button>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white/[0.02] px-3 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex -space-x-1.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--nicolas-soft)] text-[9px] font-bold text-[var(--nicolas)] ring-2 ring-[#0c1016]">N</span>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ester-soft)] text-[9px] font-bold text-[var(--ester)] ring-2 ring-[#0c1016]">E</span>
              </div>
              <span className="truncate text-[11px] text-[var(--muted)]">Nicolas & Ester</span>
            </div>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--muted)] transition-colors hover:bg-white/[0.06] hover:text-[var(--text)] disabled:opacity-50"
              title={dict.nav.logout}
              aria-label={dict.nav.logout}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 border-b border-[var(--border)] bg-[rgba(9,11,16,0.82)] backdrop-blur-xl safe-top">
        <div className="flex h-[60px] items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <Image
              src="/logo.png"
              alt="RaulFlix"
              width={64}
              height={64}
              priority
              className="h-16 w-16 object-contain"
            />
            <span className="font-display text-[20px] tracking-tight text-[var(--text)]">
              Raul<span className="text-[var(--accent)]">Flix</span>
            </span>
          </Link>

          <div className="flex items-center gap-1.5">
            <Link
              href="/movies"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/[0.05]"
              aria-label={dict.nav.movies}
            >
              <Search size={18} />
            </Link>
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/[0.05]"
              aria-label="Menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button
            aria-label="Fechar menu"
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute top-0 right-0 bottom-0 w-[min(86vw,340px)] bg-[#0d1118] border-l border-[var(--border)] shadow-2xl flex flex-col animate-fade-in">
            <div className="flex items-center justify-between px-5 h-[60px] border-b border-[var(--border)]">
              <div>
                <p className="font-display text-[20px] tracking-tight">
                  Raul<span className="text-[var(--accent)]">Flix</span>
                </p>
                <p className="text-[10px] tracking-[0.18em] uppercase text-[var(--muted)] mt-0.5">Menu</p>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/[0.05]"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {nav.map((item) => {
                const Icon = item.icon;
                const active = item.match(pathname);
                const profile = item.href.includes("nicolas") ? nicolas : item.href.includes("ester") ? ester : null;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium transition-colors",
                      active
                        ? "bg-white/[0.07] text-[var(--text)]"
                        : "text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/[0.04]",
                    )}
                  >
                    {profile ? (
                      <span
                        className={cn(
                          "inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold ring-1",
                          profile.slug === "nicolas"
                            ? "bg-[var(--nicolas-soft)] text-[var(--nicolas)] ring-[rgba(124,184,255,0.25)]"
                            : "bg-[var(--ester-soft)] text-[var(--ester)] ring-[rgba(255,154,176,0.25)]",
                        )}
                      >
                        {profile.name.slice(0, 1).toUpperCase()}
                      </span>
                    ) : (
                      <Icon size={19} strokeWidth={1.6} className={active ? "text-[var(--accent)]" : ""} />
                    )}
                    <span className="flex-1">{item.label}</span>
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[var(--border)] space-y-3 bg-[#0b0f15]">
              <button
                type="button"
                onClick={toggleSounds}
                aria-pressed={soundsEnabled}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white/[0.02] px-3 text-sm text-[var(--muted)]"
              >
                <span className="inline-flex items-center gap-2">
                  {soundsEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  {soundsLabel}
                </span>
                <span className="text-xs">{soundsEnabled ? (locale === "pt" ? "Ativos" : "On") : (locale === "pt" ? "Desativados" : "Off")}</span>
              </button>
              <Link
                href="/add"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[#140f07]"
              >
                <Plus size={17} strokeWidth={2} />
                {dict.nav.addMovie}
              </Link>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-white/[0.02] px-4 py-3 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/[0.04] disabled:opacity-50"
              >
                <LogOut size={16} />
                {dict.nav.logout}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="lg:pl-[260px] min-w-0">
        <main className="min-h-screen pb-[calc(88px+env(safe-area-inset-bottom))] lg:pb-10">
          <div className="page-wrap py-5 sm:py-7 lg:py-10">{children}</div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[rgba(10,12,17,0.9)] backdrop-blur-xl safe-bottom">
        <div className="grid grid-cols-5 items-end px-2 pt-2 pb-1.5 max-w-lg mx-auto">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            if (item.accent) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center gap-1 -mt-5"
                  aria-label={item.label}
                >
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#e8be68,#c9852a)] text-[#140f07] shadow-[0_10px_28px_rgba(226,180,90,0.32)] ring-4 ring-[#0a0c11]">
                    <Plus size={24} strokeWidth={2} />
                  </span>
                  <span className="text-[10px] font-medium text-[var(--muted)]">{item.label}</span>
                </Link>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 py-1.5 rounded-lg transition-colors min-w-0",
                  active ? "text-[var(--accent)]" : "text-[var(--muted)]",
                )}
              >
                <Icon size={20} strokeWidth={active ? 1.9 : 1.5} />
                <span className={cn("text-[10px] leading-none truncate max-w-full px-0.5", active ? "font-semibold" : "font-medium")}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
