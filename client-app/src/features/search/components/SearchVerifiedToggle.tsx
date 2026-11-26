"use client";

import { ShieldCheck } from "lucide-react";

export interface SearchVerifiedToggleProps {
  checked: boolean;
  onToggle: () => void;
  fullWidth?: boolean;
}

/**
 * عنصر تصفية «موثق فقط» (?verified=1) في البحث (ديسكتوب وموبايل)
 */
export function SearchVerifiedToggle({
  checked,
  onToggle,
  fullWidth = false,
}: SearchVerifiedToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      className={`inline-flex min-h-10 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
        fullWidth ? "w-full" : ""
      } ${
        checked
          ? "border-action bg-action text-on-action shadow-xs"
          : "border-border bg-background text-foreground hover:border-action"
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
        <span>موثق فقط</span>
      </span>
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
          checked
            ? "bg-background/20 text-on-action"
            : "bg-elevated text-muted-foreground"
        }`}
      >
        {checked ? "مفعّل" : "الكل"}
      </span>
    </button>
  );
}
