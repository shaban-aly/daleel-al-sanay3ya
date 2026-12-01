"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Check, Copy, ExternalLink, X } from "lucide-react";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { useCopyToClipboard } from "@/lib/hooks/useCopyToClipboard";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import { useHydrated } from "@/lib/hooks/useHydrated";
import {
  buildAndroidBrowserIntentUrl,
  buildEscapedTargetUrl,
  useInAppBrowser,
  type InAppBrowserKind,
} from "@/lib/hooks/useInAppBrowser";

export interface InAppBrowserEscapeModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  continueLabel: string;
  showEmailBridgeTip?: boolean;
}

const APP_LABELS: Record<Exclude<InAppBrowserKind, null | "other">, string> = {
  facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", tiktok: "TikTok",
};

export function InAppBrowserEscapeModal({
  open,
  onClose,
  title,
  description,
  continueLabel,
  showEmailBridgeTip = false,
}: InAppBrowserEscapeModalProps) {
  const hydrated = useHydrated();
  const { platform, appKind } = useInAppBrowser();
  const { copied, failed: copyFailed, copy } = useCopyToClipboard(2500);
  const [manualReveal, setManualReveal] = useState(false);
  const [showCopyFallback, setShowCopyFallback] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const intentTimerRef = useRef<number | null>(null);
  const visibilityHandlerRef = useRef<(() => void) | null>(null);
  const titleId = useId();
  const descId = useId();

  useBodyScrollLock(hydrated && open);
  useFocusTrap(dialogRef, hydrated && open, { onClose });

  const clearIntentWatchers = () => {
    if (intentTimerRef.current !== null) window.clearTimeout(intentTimerRef.current);
    if (visibilityHandlerRef.current) document.removeEventListener("visibilitychange", visibilityHandlerRef.current);
    intentTimerRef.current = null;
    visibilityHandlerRef.current = null;
  };

  useEffect(() => () => clearIntentWatchers(), []);

  if (!hydrated || !open) return null;

  const targetUrl = buildEscapedTargetUrl();
  const escapeFailedInQuery = new URLSearchParams(window.location.search).get("iab_escape_failed") === "1";
  const showManualSteps = manualReveal || escapeFailedInQuery;
  const appLabel = appKind && appKind !== "other" ? APP_LABELS[appKind] : null;

  const handleOpenAndroidBrowser = () => {
    clearIntentWatchers();
    let leftPage = false;
    const onVisibilityChange = () => {
      if (document.hidden) {
        leftPage = true;
        clearIntentWatchers();
      }
    };
    visibilityHandlerRef.current = onVisibilityChange;
    document.addEventListener("visibilitychange", onVisibilityChange);
    intentTimerRef.current = window.setTimeout(() => {
      if (!leftPage && !document.hidden) setManualReveal(true);
      clearIntentWatchers();
    }, 1000);
    window.location.href = buildAndroidBrowserIntentUrl(targetUrl);
  };

  const handleCopyLink = async () => {
    const ok = await copy(targetUrl);
    if (!ok) setShowCopyFallback(true);
  };

  const copyIcon = copied
    ? <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
    : copyFailed
      ? <AlertCircle className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      : <Copy className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />;
  const copyText = copied ? "تم نسخ الرابط" : copyFailed ? "تعذر النسخ التلقائي — انسخ من الصندوق" : "نسخ رابط الصفحة";
  const copyStyle = copied
    ? "border-action bg-action text-on-action"
    : copyFailed
      ? "border-danger bg-danger text-on-danger"
      : "border-border-strong bg-elevated text-foreground hover:bg-card";

  return createPortal(
    <div className="fixed inset-0 z-60 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 bg-black/60 backdrop-blur-xs" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="relative z-10 w-full rounded-t-[var(--radius-card)] border border-border-strong bg-popover p-5 text-start text-foreground shadow-[var(--card-shadow)] sm:max-w-md sm:rounded-[var(--radius-card)] space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id={titleId} className="text-lg font-bold text-foreground">{title}</h2>
            <p id={descId} className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-elevated text-muted-foreground transition-colors hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="size-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {platform === "android" && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleOpenAndroidBrowser}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-base font-semibold text-on-accent transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ExternalLink className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>افتح في متصفح الهاتف</span>
            </button>

            {showManualSteps && (
              <div className="rounded-xl border border-border bg-elevated p-3.5 text-sm leading-relaxed space-y-1.5">
                <p className="font-bold text-foreground">لو لم يفتح المتصفح تلقائياً:</p>
                <ol className="list-decimal ps-5 space-y-1 text-muted-foreground">
                  <li>اضغط على أيقونة النقاط الثلاث (<span dir="ltr" translate="no">⋮</span>) أعلى الشاشة.</li>
                  <li>اختر «فتح في المتصفح» أو «<span dir="ltr" translate="no">Open in browser</span>».</li>
                </ol>
              </div>
            )}
          </div>
        )}

        {platform === "ios" && (
          <div className="rounded-xl border border-border bg-elevated p-3.5 text-sm leading-relaxed space-y-2">
            <p className="font-bold text-foreground">
              {appLabel ? (
                <>خطوات الفتح من متصفح <span dir="ltr" translate="no">{appLabel}</span>:</>
              ) : (
                "خطوات الفتح في متصفح الهاتف:"
              )}
            </p>
            <ol className="list-decimal ps-5 space-y-1 text-muted-foreground">
              <li>
                {appKind === "instagram"
                  ? <>اضغط على أيقونة النقاط الثلاث (<span dir="ltr" translate="no">•••</span>) بالأعلى.</>
                  : appKind === "tiktok"
                    ? <>اضغط على زر المشاركة أو النقاط الثلاث (<span dir="ltr" translate="no">•••</span>).</>
                    : <>اضغط على أيقونة النقاط الثلاث (<span dir="ltr" translate="no">•••</span>) أسفل أو أعلى الشاشة.</>}
              </li>
              <li>اختر «الفتح في المتصفح» أو «<span dir="ltr" translate="no">Open in Safari</span>».</li>
            </ol>
          </div>
        )}

        {platform === "other" && (
          <div className="rounded-xl border border-border bg-elevated p-3.5 text-sm leading-relaxed text-muted-foreground">
            افتح قائمة الخيارات في التطبيق واختر «فتح في المتصفح» (<span dir="ltr" translate="no">Chrome</span> أو <span dir="ltr" translate="no">Safari</span>)، أو انسخ الرابط بالأسفل.
          </div>
        )}

        <div className="space-y-2">
          <button
            type="button"
            onClick={handleCopyLink}
            aria-live="polite"
            className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${copyStyle}`}
          >
            {copyIcon}
            <span>{copyText}</span>
          </button>

          {(showCopyFallback || copyFailed) && (
            <input
              type="text"
              readOnly
              dir="ltr"
              value={targetUrl}
              aria-label="رابط الصفحة للنسخ اليدوي"
              onClick={(e) => e.currentTarget.select()}
              onFocus={(e) => e.currentTarget.select()}
              className="min-h-11 w-full rounded-xl border border-border-strong bg-elevated px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
          )}
        </div>

        {showEmailBridgeTip && (
          <p className="rounded-xl border border-border bg-elevated p-3 text-xs leading-relaxed text-muted-foreground">
            يمكنك أيضاً المتابعة هنا مباشرة بالبريد الإلكتروني وكلمة المرور دون مغادرة التطبيق.
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {continueLabel}
        </button>
      </div>
    </div>,
    document.body
  );
}
