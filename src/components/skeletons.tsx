export function PosterSkeleton() {
  return (
    <div className="space-y-3">
      <div className="poster-aspect skeleton rounded-[6px]" />
      <div className="space-y-2 px-0.5">
        <div className="skeleton h-3.5 w-[85%] rounded" />
        <div className="skeleton h-3 w-[45%] rounded" />
      </div>
    </div>
  );
}

export function MovieGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:gap-x-5 xl:gap-y-10">
      {Array.from({ length: count }).map((_, i) => (
        <PosterSkeleton key={i} />
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="grid min-h-[420px] md:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col justify-end gap-4 p-8 sm:p-10">
          <div className="skeleton h-3 w-28 rounded" />
          <div className="skeleton h-12 w-4/5 rounded" />
          <div className="skeleton h-12 w-3/5 rounded" />
          <div className="skeleton h-4 w-2/3 rounded" />
          <div className="mt-4 flex gap-3">
            <div className="skeleton h-10 w-32 rounded-lg" />
            <div className="skeleton h-10 w-32 rounded-lg" />
          </div>
        </div>
        <div className="skeleton min-h-[280px]" />
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="skeleton mb-4 h-3 w-20 rounded" />
      <div className="skeleton mb-2 h-8 w-16 rounded" />
      <div className="skeleton h-3 w-24 rounded" />
    </div>
  );
}
