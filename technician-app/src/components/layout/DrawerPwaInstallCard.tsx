"use client";

import { useState } from "react";
import { Download, Share, Smartphone } from "lucide-react";
import { usePwaInstall } from "@/lib/hooks/usePwaInstall";

export interface DrawerPwaInstallCardProps {
  onInstalled: () => void;
}

/**
 * بطاقة تثبيت تطبيق الصنايعي داخل قائمة التنقل للموبايل
 */
export function DrawerPwaInstallCard({ onInstalled }: DrawerPwaInstallCardProps) {
  const { canInstall, isIosSafari, isStandalone, promptInstall } = usePwaInstall();
  const [showIosSteps, setShowIosSteps] = useState(false);

  if (isStandalone || (!canInstall && !isIosSafari)) {
    return null;
  }

  const handleInstall = async () => {
    await promptInstall();
    onInstalled();
  };

  return (
    <section
      aria-label="تثبيت تطبيق الصنايعي"
      className="rounded-card border border-border bg-elevated p-3.5 space-y-3 text-start"
    >
      <div className="flex items-start gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent-text">
          <Smartphone className="size-4" strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-bold text-foreground">ثبّت تطبيق الصنايعي</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            وصول سريع لحسابك وإشعارات الاشتراك من الشاشة الرئيسية
          </p>
        </div>
      </div>

      {canInstall ? (
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <Download className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>تثبيت التطبيق الآن</span>
        </button>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowIosSteps((prev) => !prev)}
            aria-expanded={showIosSteps}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <Share className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>خطوات التثبيت على آيفون</span>
          </button>

          {showIosSteps && (
            <p className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 text-xs font-semibold text-muted-foreground leading-relaxed">
              <Share className="size-3.5 shrink-0 text-accent-text" strokeWidth={2} aria-hidden="true" />
              <span>اضغط مشاركة ← إضافة إلى الشاشة الرئيسية</span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
