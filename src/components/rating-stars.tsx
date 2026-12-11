"use client";

import { Star, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  value: number | null;
  onChange: (value: number | null) => void;
  max?: number;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
};

export function RatingStars({ value, onChange, max = 10, disabled, className, size = "md" }: Props) {
  const current = value ?? 0;
  const starSize = size === "lg" ? "h-5 w-5 sm:h-6 sm:w-6" : size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4 sm:h-5 sm:w-5";
  const hit = size === "lg" ? "h-9 w-9 sm:h-10 sm:w-10" : "h-8 w-8 sm:h-9 sm:w-9";

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums text-[#F5F1EB]">
            {current > 0 ? current : "—"}
          </span>
          <span className="text-sm text-white/40">/ {max}</span>
        </div>
        {current > 0 && !disabled ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="inline-flex items-center gap-1 rounded-xl px-2 py-1 text-xs text-white/45 transition hover:bg-white/[0.06] hover:text-white/75"
            aria-label="Limpar nota"
            title="Limpar nota"
          >
            <X className="h-3.5 w-3.5" />
            <span>Limpar</span>
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1 sm:gap-1.5" role="radiogroup" aria-label="Nota">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
          const filled = n <= current;
          const active = n === current;
          return (
            <button
              key={n}
              type="button"
              disabled={disabled}
              role="radio"
              aria-checked={active}
              onClick={() => onChange(n === current ? null : n)}
              className={cn(
                "inline-flex items-center justify-center rounded-xl transition-all duration-150",
                hit,
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A84C]/50",
                "disabled:cursor-not-allowed disabled:opacity-60",
                active ? "bg-[#C9A84C]/15 ring-1 ring-[#C9A84C]/30 scale-[1.02]" : "hover:bg-white/[0.05] active:scale-95",
                filled ? "text-[#F6C453]" : "text-white/20 hover:text-white/45",
              )}
              aria-label={`${n} de ${max}`}
              title={`${n}/${max}`}
            >
              <Star className={cn(starSize, "transition-transform", filled ? "fill-current" : "")} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
