"use client";

import { useState } from "react";
import { ExternalLink, Smartphone, X } from "lucide-react";
import { useInAppBrowser } from "@/lib/hooks/useInAppBrowser";

export interface InAppBrowserAuthNoticeProps {
  onOpenModal: () => void;
}

export function InAppBrowserAuthNotice({
  onOpenModal,
}: InAppBrowserAuthNoticeProps) {
  const { isInAppBrowser } = useInAppBrowser();
  const [dismissed, setDismissed] = useState(false);

  if (!isInAppBrowser || dismissed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="تنبيه التصفح من داخل التطبيق"
      className="rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-start"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <Smartphone
            className="mt-0.5 size-4 shrink-0 text-warning-text"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-xs sm:text-sm font-bold text-foreground">
              تتصفح حالياً من داخل التطبيق
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              للتسجيل بحساب جوجل بسهولة، يُنصح بفتح الصفحة في متصفح الهاتف.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="إغلاق التنبيه"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <X className="size-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 ps-6">
        <button
          type="button"
          onClick={onOpenModal}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-warning/40 bg-card px-3.5 py-2 text-xs font-bold text-warning-text transition-colors hover:bg-elevated cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <ExternalLink className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>فتح في المتصفح</span>
        </button>
      </div>
    </div>
  );
}
