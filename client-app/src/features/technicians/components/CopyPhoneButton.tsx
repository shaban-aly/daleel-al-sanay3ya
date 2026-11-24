"use client";

import { Check, Copy } from "lucide-react";
import { useCopyToClipboard } from "@/lib/hooks/useCopyToClipboard";

export interface CopyPhoneButtonProps {
  phone: string;
  label?: string;
  iconOnly?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/**
 * زر نسخ رقم الهاتف إلى الحافظة مع تنبيه تفاعلي فوري
 */
export function CopyPhoneButton({
  phone,
  label = "نسخ الرقم",
  iconOnly = false,
  size = "md",
  className = "",
}: CopyPhoneButtonProps) {
  const { copied, copy } = useCopyToClipboard();

  async function handleCopy() {
    await copy(phone);
  }

  const isSmall = size === "sm";

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      title={copied ? "تم النسخ" : label}
      aria-label={copied ? "تم النسخ بنجاح" : label}
      className={`inline-flex items-center justify-center gap-1.5 font-bold transition-all duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-accent cursor-pointer ${
        iconOnly
          ? isSmall
            ? "relative min-h-10 min-w-10 rounded-lg border before:absolute before:-inset-1 before:content-['']"
            : "min-h-11 w-11 rounded-xl border-2 p-0"
          : isSmall
            ? "relative min-h-10 min-w-10 px-2.5 text-xs rounded-lg border before:absolute before:-inset-1 before:content-['']"
            : "min-h-11 px-3 text-sm rounded-xl border-2"
      } ${
        copied
          ? "border-action bg-action text-on-action shadow-xs"
          : "border-border bg-card text-foreground hover:border-accent hover:text-accent hover:bg-elevated"
      } ${className}`}
    >
      {copied ? (
        <Check className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
      ) : (
        <Copy className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
      )}
      {!iconOnly && <span>{copied ? "تم النسخ" : label}</span>}
    </button>
  );
}
