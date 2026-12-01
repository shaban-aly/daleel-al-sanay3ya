"use client";

import { useState } from "react";
import { AlertTriangle, ExternalLink, X } from "lucide-react";
import type { InAppBrowserKind } from "@/lib/hooks/useInAppBrowser";

export interface InAppBrowserAuthNoticeProps {
  isInAppBrowser: boolean;
  appKind: InAppBrowserKind;
  onOpenModal: () => void;
}

const APP_NAMES: Record<Exclude<InAppBrowserKind, null | "other">, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  messenger: "Messenger",
  tiktok: "TikTok",
};

export function InAppBrowserAuthNotice({
  isInAppBrowser,
  appKind,
  onOpenModal,
}: InAppBrowserAuthNoticeProps) {
  const [dismissed, setDismissed] = useState(false);

  if (!isInAppBrowser || dismissed) return null;

  const appName = appKind && appKind !== "other" ? APP_NAMES[appKind] : null;

  return (
    <div
      role="status"
      className="bg-warning/10 border border-warning/40 rounded-xl p-3.5 text-start space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2 min-w-0">
          <AlertTriangle
            className="size-4 shrink-0 mt-0.5 text-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="text-xs sm:text-sm font-semibold leading-relaxed text-foreground">
            {appName ? (
              <>
                أنت تتصفح من داخل تطبيق <span dir="ltr" translate="no">{appName}</span>. تسجيل الدخول بحساب <span dir="ltr">Google</span> متاح فقط في متصفح الهاتف، أو يمكنك المتابعة بالبريد الإلكتروني أدناه.
              </>
            ) : (
              <>
                أنت تتصفح من متصفح داخلي لتطبيق. تسجيل الدخول بحساب <span dir="ltr">Google</span> متاح فقط في متصفح الهاتف، أو يمكنك المتابعة بالبريد الإلكتروني أدناه.
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="إغلاق التنبيه"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X className="size-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenModal}
        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:bg-popover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ExternalLink className="size-3.5 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
        <span>فتح في المتصفح</span>
      </button>
    </div>
  );
}
