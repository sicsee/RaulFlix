"use client";

import { useRouter } from "next/navigation";

type Props = {
  period: string;
  options: { value: string; label: string }[];
  profile?: "nicolas" | "ester";
};

export function FinalCutPeriodSelect({ period, options, profile }: Props) {
  const router = useRouter();

  function changePeriod(value: string) {
    const query = new URLSearchParams({ period: value });
    if (profile) query.set("profile", profile);
    router.push(`/final-cut?${query.toString()}`);
  }

  return (
    <select
      name="period"
      value={period}
      onChange={(event) => changePeriod(event.currentTarget.value)}
      aria-label="Selecionar mês da retrospectiva"
      className="h-11 rounded-xl border border-white/10 bg-[#14171c] px-3 text-sm text-white/80 outline-none focus:border-[#C9A96E]/50"
    >
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}
