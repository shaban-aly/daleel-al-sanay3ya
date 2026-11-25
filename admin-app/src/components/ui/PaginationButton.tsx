"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { resolvePageHref } from "./pagination-utils";

export interface PageButtonProps {
  page: number;
  isCurrent?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
  getPageHref?: ((page: number) => string) | string;
  onPageChange?: (page: number) => void;
  scroll?: boolean;
}

/**
 * زر أو رابط صفحة واحد داخل مكون الترقيم
 */
export function PageButton({
  page,
  isCurrent = false,
  disabled = false,
  ariaLabel,
  className,
  children,
  getPageHref,
  onPageChange,
  scroll = false,
}: PageButtonProps) {
  const baseClasses = cn(
    "inline-flex items-center justify-center rounded-xl font-semibold select-none",
    "min-w-9 min-h-9 sm:min-w-11 sm:min-h-11 px-2.5 sm:px-3 text-xs sm:text-sm",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
    className
  );

  if (isCurrent) {
    return (
      <span
        aria-current="page"
        aria-label={ariaLabel || `الصفحة ${page}`}
        className={cn(
          baseClasses,
          "bg-accent text-on-accent font-bold shadow-xs border border-accent cursor-default"
        )}
      >
        {children}
      </span>
    );
  }

  if (disabled) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        aria-label={ariaLabel}
        className={cn(
          baseClasses,
          "opacity-40 cursor-not-allowed pointer-events-none border border-border/60 text-muted-foreground bg-card/60"
        )}
      >
        {children}
      </button>
    );
  }

  const href = resolvePageHref(getPageHref, page);
  if (href) {
    return (
      <Link
        href={href}
        scroll={scroll}
        aria-label={ariaLabel || `الانتقال إلى الصفحة ${page}`}
        onClick={() => onPageChange?.(page)}
        className={cn(
          baseClasses,
          "bg-card text-foreground border border-border hover:bg-elevated hover:border-border-strong hover:text-accent active:scale-95 motion-reduce:transform-none cursor-pointer"
        )}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel || `الانتقال إلى الصفحة ${page}`}
      onClick={() => onPageChange?.(page)}
      className={cn(
        baseClasses,
        "bg-card text-foreground border border-border hover:bg-elevated hover:border-border-strong hover:text-accent active:scale-95 motion-reduce:transform-none cursor-pointer"
      )}
    >
      {children}
    </button>
  );
}
