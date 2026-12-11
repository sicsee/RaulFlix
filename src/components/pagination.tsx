import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  basePath: string;
  page?: number;
  currentPage?: number;
  totalPages: number;
  searchParams?: Record<string, string | string[] | undefined>;
  total?: number;
  pageSize?: number;
  previousLabel?: string;
  nextLabel?: string;
};

export function Pagination({
  basePath,
  page,
  currentPage,
  totalPages,
  searchParams,
  previousLabel = "Anterior",
  nextLabel = "Próxima",
}: Props) {
  const active = currentPage ?? page ?? 1;
  if (totalPages <= 1) return null;

  function href(p: number) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams ?? {})) {
      if (!v || k === "page") continue;
      if (Array.isArray(v)) v.forEach((x) => params.append(k, x));
      else params.set(k, v);
    }
    params.set("page", String(p));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  const pages: number[] = [];
  const start = Math.max(1, active - 2);
  const end = Math.min(totalPages, active + 2);
  for (let i = start; i <= end; i++) pages.push(i);

  const prevDisabled = active <= 1;
  const nextDisabled = active >= totalPages;

  return (
    <nav
      className="mt-10 flex flex-col items-center gap-3 sm:mt-12 sm:flex-row sm:justify-center sm:gap-2"
      aria-label="Pagination"
    >
      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-center">
        <Link
          href={href(Math.max(1, active - 1))}
          aria-label={previousLabel}
          aria-disabled={prevDisabled}
          tabIndex={prevDisabled ? -1 : undefined}
          className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] px-3 text-sm font-medium transition-colors ${
            prevDisabled
              ? "pointer-events-none opacity-35 text-white/50"
              : "text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">{previousLabel}</span>
        </Link>

        <p className="min-w-[72px] text-center text-xs font-medium tabular-nums text-[var(--text-muted)] sm:hidden">
          {active} / {totalPages}
        </p>

        <Link
          href={href(Math.min(totalPages, active + 1))}
          aria-label={nextLabel}
          aria-disabled={nextDisabled}
          tabIndex={nextDisabled ? -1 : undefined}
          className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] px-3 text-sm font-medium transition-colors ${
            nextDisabled
              ? "pointer-events-none opacity-35 text-white/50"
              : "text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          <span className="hidden sm:inline">{nextLabel}</span>
          <ChevronRight size={16} />
        </Link>
      </div>

      <div className="hidden items-center gap-1.5 sm:flex">
        {start > 1 && (
          <>
            <PageLink n={1} active={active} href={href(1)} />
            {start > 2 && <span className="px-1 text-xs text-[var(--text-muted)]">…</span>}
          </>
        )}
        {pages.map((n) => (
          <PageLink key={n} n={n} active={active} href={href(n)} />
        ))}
        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="px-1 text-xs text-[var(--text-muted)]">…</span>}
            <PageLink n={totalPages} active={active} href={href(totalPages)} />
          </>
        )}
      </div>

      <p className="hidden min-w-[72px] text-center text-xs font-medium tabular-nums text-[var(--text-muted)] sm:block">
        {active} / {totalPages}
      </p>
    </nav>
  );
}

function PageLink({ n, active, href }: { n: number; active: number; href: string }) {
  const isActive = n === active;
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`inline-flex h-10 min-w-[40px] items-center justify-center rounded-xl px-3 text-sm font-medium transition-colors ${
        isActive
          ? "bg-[var(--accent)] text-white shadow-[0_2px_10px_rgba(229,9,20,0.25)]"
          : "text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
      }`}
    >
      {n}
    </Link>
  );
}
