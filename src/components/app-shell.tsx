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
  Clapperboard,
  List,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Dictionary, Locale } from "@/lib/i18n";
import { useToast } from "@/components/toast-provider";
import { ProfileAvatar } from "@/components/profile-avatar";

type Profile = { name: string; slug: string; avatarUrl: string | null };

export function AppShell({
  children,
  locale,
  dict,
  profiles,
  accountProfile,
  isAdmin,
}: {
  children: React.ReactNode;
  locale: Locale;
  dict: Dictionary;
  profiles: Profile[];
  accountProfile: "nicolas" | "ester";
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [movieSearchOpen, setMovieSearchOpen] = useState(false);
  const [movieQuery, setMovieQuery] = useState("");
  const [movieResults, setMovieResults] = useState<{ id: number; title: string; release_date: string; poster_path: string | null; media_type: "movie" | "tv" }[]>([]);
  const [movieSearching, setMovieSearching] = useState(false);

  const nav = [
    { href: "/", label: dict.nav.home, icon: Home, match: (p: string) => p === "/" },
    { href: "/movies", label: dict.nav.movies, icon: Film, match: (p: string) => p.startsWith("/movies") },
    { href: "/watchlist", label: dict.nav.watchlist, icon: Bookmark, match: (p: string) => p.startsWith("/watchlist") },
    { href: "/lists", label: locale === "pt" ? "Listas" : "Lists", icon: List, match: (p: string) => p.startsWith("/lists") },
    { href: "/final-cut", label: locale === "pt" ? "Meu mês em filmes" : "My month in films", icon: Clapperboard, match: (p: string) => p.startsWith("/final-cut") },
    { href: "/profiles/nicolas", label: "Nicolas", icon: User, match: (p: string) => p === "/profiles/nicolas" },
    { href: "/profiles/ester", label: "Ester", icon: User, match: (p: string) => p === "/profiles/ester" },
    { href: "/settings", label: dict.nav.settings, icon: Settings, match: (p: string) => p.startsWith("/settings") },
  ];

  const mobileNav = [
    { href: "/", label: dict.nav.home, icon: Home, match: (p: string) => p === "/" },
    { href: "/movies", label: dict.nav.movies, icon: Film, match: (p: string) => p.startsWith("/movies") },
    { href: "/add", label: dict.nav.addMovie, icon: Plus, match: (p: string) => p === "/add", accent: true },
    { href: "/lists", label: locale === "pt" ? "Listas" : "Lists", icon: List, match: (p: string) => p.startsWith("/lists") },
    { href: "/settings", label: dict.nav.settings, icon: Settings, match: (p: string) => p.startsWith("/settings") },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("LOGOUT_FAILED");
      toast.info("Até algum dia");
      await new Promise((resolve) => setTimeout(resolve, 1300));
      toast.info("Brincadeira");
      await new Promise((resolve) => setTimeout(resolve, 1300));
      toast.success("Até amanhã, depois de amanhã, e até sempre");
      await new Promise((resolve) => setTimeout(resolve, 900));
      router.push("/login");
      router.refresh();
    } catch {
      toast.error(locale === "pt" ? "Não foi possível sair da conta." : "Could not sign out.");
    } finally {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const query = movieQuery.trim();
    if (!movieSearchOpen || query.length < 2) {
      setMovieResults([]);
      setMovieSearching(false);
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setMovieSearching(true);
      try {
        const lang = locale === "en" ? "en-US" : "pt-BR";
        const [moviesResponse, seriesResponse] = await Promise.all([
          fetch(`/api/tmdb/search?q=${encodeURIComponent(query)}&lang=${lang}`, { signal: controller.signal }),
          fetch(`/api/tmdb/tv-search?q=${encodeURIComponent(query)}&lang=${lang}`, { signal: controller.signal }),
        ]);
        if (!moviesResponse.ok || !seriesResponse.ok) throw new Error("SEARCH_FAILED");
        const [movies, series] = await Promise.all([moviesResponse.json(), seriesResponse.json()]);
        setMovieResults([
          ...(movies.results ?? []).map((item: { id: number; title: string; release_date: string; poster_path: string | null }) => ({ ...item, media_type: "movie" as const })),
          ...(series.results ?? []).map((item: { id: number; name: string; first_air_date: string; poster_path: string | null }) => ({ id: item.id, title: item.name, release_date: item.first_air_date, poster_path: item.poster_path, media_type: "tv" as const })),
        ]);
      } catch {
        if (!controller.signal.aborted) setMovieResults([]);
      } finally {
        if (!controller.signal.aborted) setMovieSearching(false);
      }
    }, 300);
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [movieQuery, movieSearchOpen, locale]);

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
                    <ProfileAvatar
                      slug={profile.slug}
                      name={profile.name}
                      color={profile.slug === "nicolas" ? "#5B9BD5" : "#D98BA0"}
                      imageUrl={profile.avatarUrl}
                      className={cn("h-7 w-7 text-[10px] ring-1 transition-all", active && "ring-2")}
                    />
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

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white/[0.02] px-3 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex -space-x-1.5">
                {nicolas && <ProfileAvatar slug={nicolas.slug} name={nicolas.name} color="#5B9BD5" imageUrl={nicolas.avatarUrl} className="h-6 w-6 text-[9px] ring-2 ring-[#0c1016]" />}
                {ester && <ProfileAvatar slug={ester.slug} name={ester.name} color="#D98BA0" imageUrl={ester.avatarUrl} className="h-6 w-6 text-[9px] ring-2 ring-[#0c1016]" />}
              </div>
              <span className="truncate text-[11px] text-[var(--muted)]">{isAdmin ? "Nicolas · Admin" : accountProfile === "ester" ? "Ester" : "Nicolas"}</span>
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
            <button
              type="button"
              onClick={() => setMovieSearchOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/[0.05]"
              aria-label={locale === "pt" ? "Buscar filme" : "Search movies"}
            >
              <Search size={18} />
            </button>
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
                      <ProfileAvatar
                        slug={profile.slug}
                        name={profile.name}
                        color={profile.slug === "nicolas" ? "#5B9BD5" : "#D98BA0"}
                        imageUrl={profile.avatarUrl}
                        className="h-8 w-8 text-[11px]"
                      />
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
              <p className="text-center text-xs text-[var(--muted)]">{isAdmin ? "Nicolas · Admin" : accountProfile === "ester" ? "Conta Ester" : "Nicolas"}</p>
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
      {movieSearchOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/70 px-4 pt-[10vh] backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setMovieSearchOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-label={locale === "pt" ? "Buscar filmes e séries" : "Search movies and series"} className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#11151c] shadow-2xl">
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4">
              <Search size={18} className="shrink-0 text-[var(--accent)]" />
              <input autoFocus value={movieQuery} onChange={(event) => setMovieQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setMovieSearchOpen(false); }} placeholder={locale === "pt" ? "Buscar filmes e séries..." : "Search movies and series..."} className="h-14 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40" />
              <button type="button" onClick={() => setMovieSearchOpen(false)} aria-label={locale === "pt" ? "Fechar busca" : "Close search"} className="rounded-lg p-2 text-white/50 hover:bg-white/5 hover:text-white"><X size={18} /></button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {movieSearching ? <p className="px-3 py-5 text-sm text-white/50">{locale === "pt" ? "Buscando filmes..." : "Searching movies..."}</p> : null}
              {!movieSearching && movieQuery.trim().length < 2 ? <p className="px-3 py-5 text-sm text-white/50">{locale === "pt" ? "Digite pelo menos 2 caracteres." : "Type at least 2 characters."}</p> : null}
              {!movieSearching && movieQuery.trim().length >= 2 && movieResults.length === 0 ? <p className="px-3 py-5 text-sm text-white/50">{locale === "pt" ? "Nenhum filme encontrado." : "No movies found."}</p> : null}
              {movieResults.map((movie) => (
                <Link key={`${movie.media_type}-${movie.id}`} href={movie.media_type === "tv" ? `/add?type=tv&tmdbId=${movie.id}` : `/movies/tmdb/${movie.id}`} onClick={() => setMovieSearchOpen(false)} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.06]">
                  <div className="h-16 w-11 shrink-0 overflow-hidden rounded-md bg-white/[0.06]">{movie.poster_path ? <Image src={`https://image.tmdb.org/t/p/w185${movie.poster_path}`} alt="" width={44} height={64} className="h-full w-full object-cover" /> : null}</div>
                  <div className="min-w-0"><p className="truncate text-sm font-medium text-white">{movie.title}</p><p className="mt-1 text-xs text-white/45">{movie.media_type === "tv" ? (locale === "pt" ? "Série" : "Series") : (locale === "pt" ? "Filme" : "Movie")} · {movie.release_date?.slice(0, 4) || "—"}</p></div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}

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
                  className="relative flex flex-col items-center -mt-5"
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                >
                  <span className={cn(
                    "inline-flex h-14 w-14 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#e8be68,#c9852a)] text-[#140f07] transition-all duration-200",
                    active
                      ? "scale-105 ring-2 ring-[#ffe2a1] shadow-[0_0_0_5px_rgba(226,180,90,0.16),0_12px_30px_rgba(226,180,90,0.45)]"
                      : "shadow-[0_10px_28px_rgba(226,180,90,0.28)]",
                  )}>
                    <Plus size={24} strokeWidth={2} />
                  </span>
                  {active ? <span className="mt-1.5 h-1 w-5 rounded-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]" aria-hidden="true" /> : null}
                </Link>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex min-w-0 flex-col items-center gap-1 rounded-xl px-1.5 py-2 transition-all duration-200",
                  active
                    ? "-translate-y-0.5 bg-[var(--accent-soft)] text-[var(--accent)] shadow-[0_0_18px_var(--accent-soft)] ring-1 ring-[var(--accent)]/40"
                    : "text-[var(--muted)] hover:bg-white/[0.04] hover:text-[var(--text)]",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={active ? 22 : 20} strokeWidth={active ? 2.3 : 1.5} />
                <span className={cn("max-w-full truncate px-0.5 text-[10px] leading-none", active ? "font-bold" : "font-medium")}>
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
