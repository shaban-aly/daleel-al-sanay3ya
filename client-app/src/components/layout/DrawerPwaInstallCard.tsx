"use client";

import { useState } from "react";
import { Download, Share, Smartphone } from "lucide-react";
import { usePwaInstall } from "@/lib/hooks/usePwaInstall";

interface DrawerPwaInstallCardProps {
  onInstalled?: () => void;
}

export function DrawerPwaInstallCard({
  onInstalled,
}: DrawerPwaInstallCardProps) {
  const { canInstall, isIosSafari, isStandalone, promptInstall } =
    usePwaInstall();
  const [showIosHint, setShowIosHint] = useState(false);

  if (isStandalone || (!canInstall && !isIosSafari)) {
    return null;
  }

  const handleInstall = async () => {
    await promptInstall();
    onInstalled?.();
  };

  return (
    <div className="rounded-card border border-border bg-elevated p-3.5 space-y-2.5 text-start">
      <div className="space-y-1">
        <p className="text-sm font-bold text-foreground">
          تثبيت التطبيق على جهازك
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          وصول أسرع لدليل الصنايعية من شاشتك الرئيسية
        </p>
      </div>

      {canInstall ? (
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 text-xs sm:text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Download
            className="size-4 shrink-0"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>تثبيت التطبيق الآن</span>
        </button>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowIosHint((prev) => !prev)}
            aria-expanded={showIosHint}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-popover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Smartphone
              className="size-4 shrink-0 text-accent"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>تثبيت التطبيق على آيفون</span>
          </button>

          {showIosHint && (
            <p className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground">
              <Share
                className="size-3.5 shrink-0 text-accent"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>اضغط مشاركة ← إضافة إلى الشاشة الرئيسية</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
