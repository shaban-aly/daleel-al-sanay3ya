"use client";

import { VerifiedToggle } from "@/components/ui/VerifiedToggle";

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
    <VerifiedToggle
      checked={checked}
      onClick={onToggle}
      layout="split"
      fullWidth={fullWidth}
    />
  );
}
