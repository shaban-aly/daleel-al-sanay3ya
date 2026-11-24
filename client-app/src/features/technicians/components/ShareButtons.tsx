"use client";

import { useState, useEffect } from "react";
import { Check, Link as LinkIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useCopyToClipboard } from "@/lib/hooks/useCopyToClipboard";

export interface ShareButtonsProps {
  technicianId: string;
  name: string;
  categoryName?: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * أزرار مشاركة بروفايل الصنايعي عبر واتساب ونسخ الرابط المباشر
 */
export function ShareButtons({
  technicianId,
  name,
  categoryName,
  size = "md",
  className = "",
}: ShareButtonsProps) {
  const { copied, copy } = useCopyToClipboard();
  const [profileUrl, setProfileUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setProfileUrl(`${window.location.origin}/technicians/${technicianId}`);
    }
  }, [technicianId]);

  const fallbackUrl = `/technicians/${technicianId}`;
  const shareTargetUrl = profileUrl || fallbackUrl;
  const occupation = categoryName ? ` — ${categoryName}` : "";
  const shareMessage = `${name}${occupation} على دليل الصنايعية بالسويس:\n${shareTargetUrl}`;
  const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`;
  const isSmall = size === "sm";

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      {/* زر المشاركة عبر واتساب */}
      <a
        href={whatsappShareUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="شارك بروفايل الفني على واتساب"
        title="مشاركة على واتساب"
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card font-semibold text-foreground transition-all duration-150 hover:border-action hover:text-action hover:bg-elevated active:scale-[0.98] ${
          isSmall ? "h-9 px-3 text-xs" : "min-h-10 px-4 text-sm"
        }`}
      >
        <WhatsAppIcon className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
        <span>مشاركة</span>
      </a>

      {/* زر نسخ الرابط المباشر */}
      <button
        type="button"
        onClick={() => copy(shareTargetUrl)}
        aria-label={copied ? "تم نسخ رابط الصفحة" : "نسخ رابط الصفحة"}
        title={copied ? "تم النسخ" : "نسخ الرابط"}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer ${
          isSmall ? "h-9 px-3 text-xs" : "min-h-10 px-4 text-sm"
        } ${
          copied
            ? "border-action bg-action text-on-action shadow-xs"
            : "border-border bg-card text-foreground hover:border-accent hover:text-accent hover:bg-elevated"
        }`}
      >
        {copied ? (
          <Check className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
        ) : (
          <LinkIcon className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
        )}
        <span>{copied ? "تم النسخ" : "نسخ الرابط"}</span>
      </button>
    </div>
  );
}
