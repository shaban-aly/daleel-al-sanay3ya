import * as React from "react";
import { cn } from "@/lib/utils";

export const Skeleton = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "animate-pulse motion-reduce:animate-none rounded-[var(--radius-card)] bg-elevated",
      className
    )}
    aria-hidden="true"
    {...props}
  />
);
Skeleton.displayName = "Skeleton";
