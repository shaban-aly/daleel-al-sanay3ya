"use client";

import { useState } from "react";
import { Download, Share, Smartphone } from "lucide-react";
import { usePwaInstall } from "@/lib/hooks/usePwaInstall";

export function FooterInstallButton() {
  const { canInstall, isIosSafari, isStandalone, promptInstall } =
    usePwaInstall();
  const [showIosHint, setShowIosHint] = useState(false);

  if (isStandalone || (!canInstall && !isIosSafari)) {
    return null;
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      {canInstall ? (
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
