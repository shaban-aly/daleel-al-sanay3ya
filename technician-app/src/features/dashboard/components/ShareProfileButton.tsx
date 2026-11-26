"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { Button, WhatsAppIcon } from "@/components/ui";

export interface ShareProfileButtonProps {
  technicianId: string;
  technicianName: string;
  isPubliclyVisible: boolean;
  clientAppUrl: string;
}

export function ShareProfileButton({
  technicianId,
  technicianName,
  isPubliclyVisible,
  clientAppUrl,
}: ShareProfileButtonProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const baseUrl = clientAppUrl.replace(/\/+$/, "");
  const publicUrl = `${baseUrl}/technicians/${technicianId}`;
  const previewUrl = `${publicUrl}?src=tech_preview`;
  const shareText = `تواصل معي مباشرة عبر صفحتي في دليل الصنايعية (${technicianName}):\n${publicUrl}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  async function handleCopy() {
    if (!isPubliclyVisible) return;
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError("تعذر نسخ الرابط تلقائياً. يرجى نسخه من صفحة المعاينة.");
    }
  }

  return (
    <div className="space-y-2 pt-1">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={!isPubliclyVisible}
          onClick={handleCopy}
          title={
            isPubliclyVisible
              ? "نسخ رابط صفحتك لمشاركته مع العملاء"
              : "متاح فقط عندما يكون ملفك ظاهراً في الدليل العام"
          }
          icon={
            copied ? (
              <Check className="size-4 text-action-text" strokeWidth={2} />
            ) : (
              <Copy className="size-4" strokeWidth={2} />
            )
          }
          className="w-full text-sm min-h-11 px-3"
        >
          {copied ? "تم نسخ الرابط" : "نسخ رابط صفحتي"}
        </Button>

        {isPubliclyVisible ? (
          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-action px-3 py-2 text-sm font-semibold text-on-action transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <WhatsAppIcon className="size-4" />
            <span>مشاركة عبر واتساب</span>
            <Share2
              className="size-3.5 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </a>
        ) : (
          <Button
            type="button"
            variant="action"
            disabled
            title="متاح فقط عندما يكون ملفك ظاهراً في الدليل العام"
            icon={<WhatsAppIcon className="size-4" />}
            className="w-full text-sm min-h-11 px-3"
          >
            مشاركة عبر واتساب
          </Button>
        )}

        {isPubliclyVisible ? (
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>معاينة صفحتي</span>
            <ExternalLink
              className="size-4 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </a>
        ) : (
          <Button
            type="button"
            variant="secondary"
            disabled
            title="المعاينة متاحة عند اكتمال شروط الظهور في الدليل"
            icon={<ExternalLink className="size-4" strokeWidth={2} />}
            className="w-full text-sm min-h-11 px-3"
          >
            معاينة صفحتي
          </Button>
        )}
      </div>

      <span className="sr-only" aria-live="polite">
        {copied ? "تم نسخ رابط صفحتك إلى الحافظة" : ""}
      </span>

      {copyError && (
        <p role="alert" className="text-xs font-semibold text-danger-text text-start">
          {copyError}
        </p>
      )}

      {!isPubliclyVisible && (
        <p className="text-xs text-muted-foreground leading-relaxed">
          أزرار المشاركة والمعاينة تتفعل تلقائياً بمجرد استيفاء جميع شروط الظهور الخمسة.
        </p>
      )}
    </div>
  );
}
