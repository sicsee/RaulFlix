"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Languages } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { useToast } from "@/components/toast-provider";

export function LocaleToggle({ locale, label }: { locale: Locale; label?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const next = locale === "pt" ? "en" : "pt";

  function toggle() {
    startTransition(async () => {
      try {
        const response = await fetch("/api/locale", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: next }),
        });
        if (!response.ok) throw new Error("LOCALE_SAVE_FAILED");
        toast.success(next === "pt" ? "Idioma atualizado." : "Language updated.");
        router.refresh();
      } catch {
        toast.error(locale === "pt" ? "Não foi possível alterar o idioma." : "Could not change the language.");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)] transition disabled:opacity-60"
      aria-label={label ?? "Switch language"}
      title={label ?? "Switch language"}
    >
      <Languages size={14} />
      <span>{locale === "pt" ? "PT" : "EN"}</span>
    </button>
  );
}
