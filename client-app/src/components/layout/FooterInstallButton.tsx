"use client";

import { useState } from "react";
import { Download, ExternalLink, Share, Smartphone } from "lucide-react";
import { useInAppBrowser } from "@/lib/hooks/useInAppBrowser";
import { usePwaInstall } from "@/lib/hooks/usePwaInstall";
import { InAppBrowserEscapeModal } from "./InAppBrowserEscapeModal";

export function FooterInstallButton() {
  const { isInAppBrowser } = useInAppBrowser();
  const { canInstall, isIosSafari, isStandalone, promptInstall } =
    usePwaInstall();
  const [showIosHint, setShowIosHint] = useState(false);
  const [showEscapeModal, setShowEscapeModal] = useState(false);

  const showIabInstall = isInAppBrowser && !isStandalone;

  if (isStandalone || (!showIabInstall && !canInstall && !isIosSafari)) {
    return null;
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      {showIabInstall ? (
        <>
          <button
            type="button"
            onClick={() => setShowEscapeModal(true)}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-border-strong bg-elevated px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-popover cursor-pointer"
          >
            <ExternalLink
              className="size-4 shrink-0 text-accent"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>لتثبيت التطبيق، افتح في المتصفح</span>
          </button>

          <InAppBrowserEscapeModal
            open={showEscapeModal}
            onClose={() => setShowEscapeModal(false)}
            title="ثبّت التطبيق من متصفح الهاتف"
            description="لتثبيت تطبيق دليل الصنايعية على شاشتك الرئيسية، افتح الصفحة في متصفح الهاتف أولاً."
            continueLabel="إغلاق"
          />
        </>
      ) : canInstall ? (
        <button
          type="button"
          onClick={promptInstall}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-border-strong bg-elevated px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-popover cursor-pointer"
        >
          <Download
            className="size-4 shrink-0 text-accent"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>تثبيت التطبيق على جهازك</span>
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setShowIosHint((prev) => !prev)}
            aria-expanded={showIosHint}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-border-strong bg-elevated px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-popover cursor-pointer"
          >
            <Smartphone
              className="size-4 shrink-0 text-accent"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>تثبيت التطبيق على آيفون</span>
          </button>
          {showIosHint && (
            <p className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-border bg-elevated px-3 py-1.5 text-xs font-semibold text-muted-foreground">
              <Share
                className="size-3.5 shrink-0 text-accent"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>اضغط مشاركة ← إضافة إلى الشاشة الرئيسية</span>
            </p>
          )}
        </>
      )}
    </div>
  );
}
