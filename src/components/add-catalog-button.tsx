import Link from "next/link";
import { Plus } from "lucide-react";

export function AddCatalogButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#e6b15c] px-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(230,177,92,0.18)] transition hover:bg-[#f0c06f]"
    >
      <Plus size={16} />
      {label}
    </Link>
  );
}
