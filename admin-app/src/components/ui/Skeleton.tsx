import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Skeleton — حالة التحميل من DESIGN.md
 * bg-elevated animate-pulse — لا ألوان خام. لا dark: يدوي.
 */

export const Skeleton = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "animate-pulse rounded-[var(--radius-card)] bg-elevated",
      className
    )}
    aria-hidden="true"
    {...props}
  />
);
Skeleton.displayName = "Skeleton";
