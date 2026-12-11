import type { ReactNode } from "react";
import { MovieCard } from "@/components/movie-card";
import type { MovieCardDTO } from "@/lib/types";
import type { Locale } from "@/lib/i18n";

type Props = {
  movies?: MovieCardDTO[];
  locale?: Locale;
  priorityCount?: number;
  children?: ReactNode;
  className?: string;
};

export function MovieGrid({ movies, locale, priorityCount = 0, children, className = "" }: Props) {
  const cls = `stagger-grid grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:gap-x-5 xl:gap-y-10 ${className}`.trim();
  if (children) return <div className={cls}>{children}</div>;
  return (
    <div className={cls}>
      {(movies ?? []).map((movie, index) => (
        <MovieCard key={movie.id} movie={movie} locale={(locale ?? "pt") as Locale} priority={index < priorityCount} />
      ))}
    </div>
  );
}
