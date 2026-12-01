"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Info, Mail } from "lucide-react";
import { Button, Modal } from "@/components/ui";
import {
  buildAndroidBrowserIntentUrl,
  buildEscapedTargetUrl,
  useInAppBrowser,
  type InAppBrowserAppKind,
} from "@/lib/hooks/useInAppBrowser";
import { copyToClipboard } from "@/lib/utils";

export interface InAppBrowserEscapeModalProps {
  open: boolean;
  onClose: () => void;
}

function renderIosGuidance(appKind: InAppBrowserAppKind) {
  if (appKind === "facebook" || appKind === "messenger") {
    return "اضغط على علامة (•••) أسفل أو أعلى الشاشة ثم اختر «فتح في المتصفح الخارجي».";
  }
  if (appKind === "instagram") {
    return "اضغط على (•••) في الزاوية العلوية ثم اختر «فتح في المتصفح الخارجي».";
  }
  if (appKind === "tiktok") {
    return (
      <>
        اضغط على سهم المشاركة ثم اختر «فتح في المتصفح»{" "}
        <span dir="ltr" translate="no">(Open in browser)</span>.
      </>
    );
  }
  return (
    <>
      اضغط على قائمة الخيارات ثم اختر «فتح في{" "}
      <span dir="ltr" translate="no">Safari</span>».
    </>
  );
}

export function InAppBrowserEscapeModal({
  open,
  onClose,
}: InAppBrowserEscapeModalProps) {
  const { platform, appKind } = useInAppBrowser();
  const [androidManualRevealed, setAndroidManualRevealed] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  const timerRef = useRef<number | null>(null);
  const visibilityHandlerRef = useRef<(() => void) | null>(null);
  const manualInputRef = useRef<HTMLInputElement>(null);

  const escapedUrl =
    open && typeof window !== "undefined" ? buildEscapedTargetUrl() : "";
  const hasFailedEscapeParam =
    open &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("iab_escape_failed") === "1";
  const showAndroidManualSteps = androidManualRevealed || hasFailedEscapeParam;

  const cleanupListeners = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (visibilityHandlerRef.current) {
      document.removeEventListener("visibilitychange", visibilityHandlerRef.current);
      visibilityHandlerRef.current = null;
    }
  };

  useEffect(() => () => cleanupListeners(), []);

  const handleClose = () => {
    cleanupListeners();
    setAndroidManualRevealed(false);
    setCopyStatus("idle");
    onClose();
  };

  const handleOpenAndroidBrowser = () => {
    if (!escapedUrl) return;
    cleanupListeners();

    const onVisibilityChange = () => {
      if (document.hidden) cleanupListeners();
    };
    visibilityHandlerRef.current = onVisibilityChange;
    document.addEventListener("visibilitychange", onVisibilityChange);

    timerRef.current = window.setTimeout(() => {
      if (!document.hidden) setAndroidManualRevealed(true);
      cleanupListeners();
    }, 1000);

    window.location.href = buildAndroidBrowserIntentUrl(escapedUrl);
  };

  const handleCopyLink = async () => {
    if (!escapedUrl) return;
    if (await copyToClipboard(escapedUrl)) {
      setCopyStatus("copied");
      return;
    }
    setCopyStatus("manual");
    window.setTimeout(() => {
      manualInputRef.current?.focus();
      manualInputRef.current?.select();
    }, 0);
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="افتح الصفحة في المتصفح للمتابعة"
      description="تسجيل الدخول بحساب جوجل وتصوير البطاقة يعملان بشكل أفضل وأكثر أماناً من متصفح الهاتف مباشرة."
    >
      <div className="space-y-3.5 text-start">
        {platform === "android" && (
          <div className="space-y-2.5">
            <Button
              type="button"
              variant="primary"
              onClick={handleOpenAndroidBrowser}
              icon={<ExternalLink className="size-4" strokeWidth={2} />}
              className="w-full"
            >
              فتح في متصفح الهاتف
            </Button>
            {showAndroidManualSteps && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs leading-relaxed text-foreground"
              >
                <Info className="mt-0.5 size-4 shrink-0 text-warning-text" strokeWidth={2} aria-hidden="true" />
                <p>
                  لم يفتح تلقائياً؟ اضغط على النقاط الثلاث (⋮) بالأعلى واختر «فتح في المتصفح»
                </p>
              </div>
            )}
          </div>
        )}

        {platform === "ios" && (
          <div className="space-y-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs leading-relaxed text-foreground">
            <p className="font-semibold">{renderIosGuidance(appKind)}</p>
            <p className="text-muted-foreground">
              أو سجّل بالبريد الإلكتروني بالأسفل؛ وعند فتح رابط التأكيد من إيميلك سيفتح التطبيق تلقائياً في{" "}
              <span dir="ltr" translate="no">Safari</span>.
            </p>
          </div>
        )}

        {platform === "other" && (
          <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs leading-relaxed text-foreground">
            افتح قائمة الخيارات في التطبيق واختر فتح الرابط في المتصفح الخارجي، أو انسخ الرابط بالأسفل.
          </div>
        )}

        <div className="space-y-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-popover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {copyStatus === "copied" ? (
              <>
                <Check className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
                <span className="text-action-text">تم نسخ الرابط! الصقه في المتصفح</span>
              </>
            ) : (
              <>
                <Copy className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>نسخ رابط الصفحة</span>
              </>
            )}
          </button>

          {copyStatus === "manual" && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground">
                حدّد الرابط التالي وانسخه يدوياً ثم الصقه في المتصفح:
              </p>
              <input
                ref={manualInputRef}
                type="text"
                dir="ltr"
                readOnly
                value={escapedUrl}
                aria-label="رابط الصفحة للنسخ اليدوي"
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
                className="min-h-11 w-full rounded-xl border border-border-strong bg-elevated px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <Mail className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>المتابعة بالبريد الإلكتروني هنا</span>
        </button>
      </div>
    </Modal>
  );
}
