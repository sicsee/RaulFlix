import Link from "next/link";
import { Bookmark, Film, Plus, Search } from "lucide-react";

type Props = {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  icon?: "film" | "search" | "bookmark";
};

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  secondaryLabel,
  secondaryHref,
  icon = "film",
}: Props) {
  const Icon = icon === "search" ? Search : icon === "bookmark" ? Bookmark : Film;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center sm:px-10 sm:py-20">
      {/* subtle decorative poster-frame motif */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2"
      >
        <div className="h-48 w-36 rotate-[-6deg] rounded-md border border-[var(--border)] bg-[var(--surface-2)] opacity-40" />
        <div className="absolute left-6 top-4 h-48 w-36 rotate-[8deg] rounded-md border border-[var(--border)] bg-[var(--surface-2)] opacity-25" />
      </div>
      <div className="fade-rise relative mx-auto max-w-md">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--accent)_25%,var(--border))] bg-[color-mix(in_srgb,var(--accent-soft)_55%,var(--bg-elevated))] text-[var(--accent)] shadow-[0_0_0_6px_rgba(212,168,90,0.05)]">
          <Icon className="h-6 w-6" strokeWidth={1.5} />
        </div>
        <h3 className="font-display text-[28px] leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[34px]">
          {title}
        </h3>
        <p className="mx-auto mt-3 max-w-[36ch] text-[14px] leading-relaxed text-[var(--muted)] sm:text-[15px]">
          {description}
        </p>
        {(actionLabel && actionHref) || (secondaryLabel && secondaryHref) ? (
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            {actionLabel && actionHref ? (
              <Link
                href={actionHref}
                className="btn-primary inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 text-sm"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {actionLabel}
              </Link>
            ) : null}
            {secondaryLabel && secondaryHref ? (
              <Link
                href={secondaryHref}
                className="btn-secondary inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 text-sm"
              >
                {secondaryLabel}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
