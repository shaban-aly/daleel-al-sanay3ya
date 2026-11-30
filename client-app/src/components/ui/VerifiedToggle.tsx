"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VerifiedToggleProps {
  checked: boolean;
  href?: string;
  onClick?: () => void;
  layout?: "inline" | "compact" | "split";
  fullWidth?: boolean;
  className?: string;
}

/**
 * عنصر تصفية مشترك لخيار «موثق فقط» (?verified=1) عبر صفحات التصنيفات والبحث
 */
export function VerifiedToggle({
  checked,
  href,
  onClick,
  layout = "inline",
  fullWidth = false,
  className,
}: VerifiedToggleProps) {
  const layoutClass =
    layout === "compact"
      ? "min-h-11 justify-center gap-1.5 rounded-full px-3"
      : layout === "split"
      ? "min-h-11 justify-between gap-2 rounded-xl px-3 py-2"
      : "min-h-9 justify-center gap-1.5 rounded-xl px-3 py-1.5";

  const stateClass = checked
    ? "border-action bg-action text-on-action shadow-xs"
    : "border-border bg-card text-foreground hover:border-action";

  const classes = cn(
    "inline-flex shrink-0 items-center border text-xs font-bold transition-all active:scale-[0.98]",
    layoutClass,
    fullWidth && "w-full",
    stateClass,
    className
  );

  const label = (
    <span className="inline-flex items-center gap-1.5">
      <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
      <span>موثق فقط</span>
    </span>
  );

  const statusPill = layout === "split" && (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[11px] font-bold",
        checked
          ? "bg-background/20 text-on-action"
          : "bg-elevated text-muted-foreground"
      )}
    >
      {checked ? "مفعّل" : "الكل"}
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        scroll={false}
        aria-current={checked ? "true" : undefined}
        className={classes}
      >
        {label}
        {statusPill}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={checked}
      className={cn(classes, "cursor-pointer")}
    >
      {label}
      {statusPill}
    </button>
  );
}
