"use client";

import { AlertCircle, Check, Link as LinkIcon, Share2 } from "lucide-react";
import { useCopyToClipboard } from "@/lib/hooks/useCopyToClipboard";
import { useHydrated } from "@/lib/hooks/useHydrated";

export interface ShareButtonsProps {
  technicianId: string;
  name: string;
  categoryName?: string;
  technicianTitle?: string | null;
  areaName?: string | null;
  size?: "sm" | "md";
  className?: string;
}

/**
 * أزرار مشاركة بروفايل الصنايعي عبر واجهة المشاركة العامة بنظام التشغيل ونسخ الرابط المباشر
 */
export function ShareButtons({
  technicianId,
  name,
  categoryName,
  technicianTitle,
  areaName,
  size = "md",
  className = "",
}: ShareButtonsProps) {
  const {
    copied: linkCopied,
    failed: linkFailed,
    copy: copyLink,
  } = useCopyToClipboard(2000);
  const {
    copied: shareCopied,
    failed: shareFailed,
    copy: copyShare,
  } = useCopyToClipboard(2500);
  const hydrated = useHydrated();

  const fallbackUrl = `/technicians/${technicianId}`;
  const shareTargetUrl =
    hydrated && typeof window !== "undefined"
      ? `${window.location.origin}${fallbackUrl}`
      : fallbackUrl;

  const role = technicianTitle || (categoryName ? `فني ${categoryName}` : "صنايعي");
  const location = areaName ? ` من ${areaName}` : "";

  const shareTitle = `${name} — ${role}${location} | دليل الصنايعية بالسويس`;
  const shareText = `تواصل مع ${name} (${role}${location}) على دليل الصنايعية بالسويس:`;
  const fullShareMessage = `${shareText}\n${shareTargetUrl}`;

  const isSmall = size === "sm";
  const iconSize = isSmall ? "size-3.5" : "size-4";
  const sizeClasses = isSmall ? "min-h-11 px-3 text-xs" : "min-h-11 px-4 text-sm";

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareTargetUrl,
        });
        return;
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") {
          return;
        }
      }
    }

    await copyShare(fullShareMessage);
  };

  const shareLabel = shareCopied
    ? "تم نسخ البيانات للمشاركة"
    : shareFailed
      ? "تعذر النسخ"
      : "مشاركة";
  const linkLabel = linkCopied
    ? "تم النسخ"
    : linkFailed
      ? "تعذر النسخ"
      : "نسخ الرابط";

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleShare}
        aria-live="polite"
        aria-label={shareCopied || shareFailed ? shareLabel : "مشاركة بروفايل الفني"}
        title={shareLabel}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer ${sizeClasses} ${
          shareCopied
            ? "border-action bg-action text-on-action shadow-xs"
            : shareFailed
              ? "border-danger bg-danger text-on-danger shadow-xs"
              : "border-border bg-card text-foreground hover:border-accent hover:text-accent hover:bg-elevated"
        }`}
      >
        {shareCopied ? (
          <Check className={iconSize} strokeWidth={2} aria-hidden="true" />
        ) : shareFailed ? (
          <AlertCircle className={iconSize} strokeWidth={2} aria-hidden="true" />
        ) : (
          <Share2 className={iconSize} strokeWidth={2} aria-hidden="true" />
        )}
        <span>{shareLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => copyLink(shareTargetUrl)}
        aria-live="polite"
        aria-label={linkCopied || linkFailed ? linkLabel : "نسخ رابط الصفحة"}
        title={linkLabel}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer ${sizeClasses} ${
          linkCopied
            ? "border-action bg-action text-on-action shadow-xs"
            : linkFailed
              ? "border-danger bg-danger text-on-danger shadow-xs"
              : "border-border bg-card text-foreground hover:border-accent hover:text-accent hover:bg-elevated"
        }`}
      >
        {linkCopied ? (
          <Check className={iconSize} strokeWidth={2} aria-hidden="true" />
        ) : linkFailed ? (
          <AlertCircle className={iconSize} strokeWidth={2} aria-hidden="true" />
        ) : (
          <LinkIcon className={iconSize} strokeWidth={2} aria-hidden="true" />
        )}
        <span>{linkLabel}</span>
      </button>
    </div>
  );
}
