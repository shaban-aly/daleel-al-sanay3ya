"use client";

import { VerifiedToggle } from "@/components/ui/VerifiedToggle";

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
  return (
    <VerifiedToggle
      checked={checked}
      href={href}
      onClick={onClick}
      layout={compact ? "compact" : "inline"}
    />
  );
}
