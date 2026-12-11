import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  basePath: string;
  page: number;
  totalPages: number;
  searchParams: Record<string, string | string[] | undefined>;
};

function buildHref(
  basePath: string,
  searchParams: Record<string, string | string[] | undefined>,
  page: number,
) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    if (k === "page") continue;
    if (typeof v === "string" && v) params.set(k, v);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function Pagination({ basePath, page, totalPages, searchParams }: Props) {
  if (totalPages <= 1) return null;

  const pages: (number | "...")[] = [];
  const window = 1;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - window && i <= page + window)) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "...") {
      pages.push("...");
    }
  }

  return (
    <nav className="flex items-center justify-center gap-2 pt-4" aria-label="Paginação">
      <Link
        href={buildHref(basePath, searchParams, page - 1)}
        aria-disabled={page <= 1}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.02] transition ${
          page <= 1
            ? "pointer-events-none opacity-35"
            : "text-white/70 hover:bg-white/[0.06] hover:text-white"
        }`}
      >
        <ChevronLeft size={16} />
      </Link>

      <div className="flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-white/[0.02] px-2 py-1.5">
        {pages.map((p, i) =>
          p === "..." ? (
            <span key={`e-${i}`} className="px-2 text-sm text-white/25">
              …
            </span>
          ) : (
            <Link
              key={p}
              href={buildHref(basePath, searchParams, p)}
              className={`inline-flex min-w-[2rem] h-8 items-center justify-center rounded-full px-2.5 text-sm transition ${
                p === page
                  ? "bg-[#e6b15c] font-semibold text-[#120f0a] shadow-[0_4px_14px_rgba(230,177,92,0.2)]"
                  : "text-white/55 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              {p}
            </Link>
          ),
        )}
      </div>

      <Link
        href={buildHref(basePath, searchParams, page + 1)}
        aria-disabled={page >= totalPages}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.02] transition ${
          page >= totalPages
            ? "pointer-events-none opacity-35"
            : "text-white/70 hover:bg-white/[0.06] hover:text-white"
        }`}
      >
        <ChevronRight size={16} />
      </Link>
    </nav>
  );
}
