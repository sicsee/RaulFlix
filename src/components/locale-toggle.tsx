"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Languages } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export function LocaleToggle({ locale, label }: { locale: Locale; label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = locale === "pt-BR" ? "en" : "pt-BR";

  function toggle() {
    startTransition(async () => {
      await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: next }),
      });
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)] transition disabled:opacity-60"
      aria-label={label ?? "Switch language"}
      title={label ?? "Switch language"}
    >
      <Languages size={14} />
      <span>{locale === "pt-BR" ? "PT" : "EN"}</span>
    </button>
  );
}
