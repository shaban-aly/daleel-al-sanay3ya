"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export interface CategoryVerifiedToggleProps {
  checked: boolean;
  href?: string;
  onClick?: () => void;
  compact?: boolean;
}

/**
 * مفتاح تصفية «موثق فقط» (?verified=1) في صفحات التصنيفات
 */
export function CategoryVerifiedToggle({
  checked,
  href,
  onClick,
  compact = false,
}: CategoryVerifiedToggleProps) {
  const baseClass = compact
    ? "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all active:scale-[0.98]"
    : "inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all active:scale-[0.98]";

  const stateClass = checked
    ? "border-action bg-action text-on-action shadow-2xs"
    : "border-border bg-card text-foreground hover:border-action";

  const content = (
    <>
      <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
      <span>موثق فقط</span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        scroll={false}
        aria-current={checked ? "true" : undefined}
        className={`${baseClass} ${stateClass}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={checked}
      className={`${baseClass} ${stateClass} cursor-pointer`}
    >
      {content}
    </button>
  );
}
