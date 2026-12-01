"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Download, Share, Smartphone, X } from "lucide-react";
import { useInAppBrowser } from "@/lib/hooks/useInAppBrowser";
import { usePwaInstall } from "@/lib/hooks/usePwaInstall";

export function InstallPromptBanner() {
  const pathname = usePathname();
  const { isInAppBrowser } = useInAppBrowser();
  const {
    canInstall,
    isIosSafari,
    isStandalone,
    isDismissed,
    promptInstall,
    dismiss,
  } = usePwaInstall();

  const [showIosSteps, setShowIosSteps] = useState(false);

  const isVisible =
    pathname === "/" &&
    !isStandalone &&
    !isDismissed &&
    (canInstall || isIosSafari);

  if (!isVisible || isInAppBrowser) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label="تثبيت تطبيق بوابة الصنايعية"
      className="w-full border-b border-border bg-elevated text-foreground"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Smartphone
            className="size-4 shrink-0 text-accent"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="truncate text-xs sm:text-sm font-semibold text-foreground">
            <span>تطبيق بوابة الصنايعية</span>
            <span className="hidden sm:inline font-normal text-muted-foreground">
              {" "}
              — وصول أسرع لملفك واشتراكك من شاشتك الرئيسية
            </span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {canInstall ? (
            <button
              type="button"
              onClick={promptInstall}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <Download className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>تثبيت</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowIosSteps((prev) => !prev)}
              aria-expanded={showIosSteps}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <Share className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>خطوات التثبيت</span>
            </button>
          )}

          <button
            type="button"
            onClick={dismiss}
            aria-label="إغلاق شريط التثبيت"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <X className="size-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>

      {showIosSteps && !canInstall && (
        <div className="border-t border-border bg-card">
          <p className="mx-auto flex max-w-7xl items-center gap-1.5 px-4 sm:px-6 lg:px-8 py-2 text-xs font-semibold text-muted-foreground">
            <Share className="size-3.5 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
            <span>اضغط مشاركة ← إضافة إلى الشاشة الرئيسية</span>
          </p>
        </div>
      )}
    </aside>
  );
}
