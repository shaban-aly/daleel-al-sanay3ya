"use client";

import { useState, useEffect } from "react";
import { Check, Link as LinkIcon, Share2 } from "lucide-react";
import { useCopyToClipboard } from "@/lib/hooks/useCopyToClipboard";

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
  const { copied: linkCopied, copy: copyLink } = useCopyToClipboard(2000);
  const { copied: shareCopied, copy: copyShare } = useCopyToClipboard(2500);
  const [profileUrl, setProfileUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setProfileUrl(`${window.location.origin}/technicians/${technicianId}`);
    }
  }, [technicianId]);

  const fallbackUrl = `/technicians/${technicianId}`;
  const shareTargetUrl = profileUrl || fallbackUrl;

  const role = technicianTitle || (categoryName ? `فني ${categoryName}` : "صنايعي");
  const location = areaName ? ` في ${areaName}` : "";

  // عنوان المشاركة
  const shareTitle = `${name} — ${role}${location} | دليل الصنايعية بالسويس`;

  // نص المشاركة المنطقي والواضح
  const shareText = `تواصل مع ${name} (${role}${location}) على دليل الصنايعية بالسويس:`;

  // الرسالة الكاملة مع الرابط في حال النسخ كبديل
  const fullShareMessage = `${shareText}\n${shareTargetUrl}`;

  const isSmall = size === "sm";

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
        // عند إغلاق أو إلغاء المستخدم لقائمة المشاركة الأصلية، لا نقوم بأي إجراء إضافي
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    // بديل ذكي في حال عدم دعم المتصفح لـ Web Share API أو حدوث خطأ
    await copyShare(fullShareMessage);
  };

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      {/* زر المشاركة العامة */}
      <button
        type="button"
        onClick={handleShare}
        aria-label={shareCopied ? "تم نسخ البيانات للمشاركة" : "مشاركة بروفايل الفني"}
        title={shareCopied ? "تم نسخ البيانات للمشاركة" : "مشاركة"}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer ${
          isSmall ? "min-h-11 px-3 text-xs" : "min-h-11 px-4 text-sm"
        } ${
          shareCopied
            ? "border-action bg-action text-on-action shadow-xs"
            : "border-border bg-card text-foreground hover:border-accent hover:text-accent hover:bg-elevated"
        }`}
      >
        {shareCopied ? (
          <Check className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
        ) : (
          <Share2 className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
        )}
        <span>{shareCopied ? "تم نسخ البيانات للمشاركة" : "مشاركة"}</span>
      </button>

      {/* زر نسخ الرابط المباشر */}
      <button
        type="button"
        onClick={() => copyLink(shareTargetUrl)}
        aria-label={linkCopied ? "تم نسخ رابط الصفحة" : "نسخ رابط الصفحة"}
        title={linkCopied ? "تم النسخ" : "نسخ الرابط"}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer ${
          isSmall ? "min-h-11 px-3 text-xs" : "min-h-11 px-4 text-sm"
        } ${
          linkCopied
            ? "border-action bg-action text-on-action shadow-xs"
            : "border-border bg-card text-foreground hover:border-accent hover:text-accent hover:bg-elevated"
        }`}
      >
        {linkCopied ? (
          <Check className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
        ) : (
          <LinkIcon className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
        )}
        <span>{linkCopied ? "تم النسخ" : "نسخ الرابط"}</span>
      </button>
    </div>
  );
}
