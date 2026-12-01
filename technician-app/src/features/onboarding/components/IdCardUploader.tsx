"use client";

import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { AlertCircle, Camera, CheckCircle2, Loader2, RefreshCw, Smartphone, Trash2 } from "lucide-react";
import { IdCardCameraModal, ImageSourceModal, useImageUploadState } from "@/components/ui";
import { useInAppBrowser } from "@/lib/hooks/useInAppBrowser";
import type { CompressionOptions } from "@/lib/image-compression";
import { cn } from "@/lib/utils";
import { InAppCameraFallbackHint } from "./InAppCameraFallbackHint";

export interface IdCardUploaderProps {
  label?: string;
  helperText?: ReactNode;
  emptyPrompt?: string;
  error?: string;
  disabled?: boolean;
  enableSourceChoice?: boolean;
  compressionOptions?: CompressionOptions;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  onFileReady: (file: File | null) => void;
  onCompressingChange?: (compressing: boolean) => void;
}

const DEFAULT_HELPER_TEXT = (
  <>
    <span dir="ltr" translate="no">JPG</span> أو{" "}
    <span dir="ltr" translate="no">PNG</span> أو{" "}
    <span dir="ltr" translate="no">WebP</span> — تُضغط تلقائياً لأقل من 400 كيلوبايت
  </>
);

export function IdCardUploader({
  label = "صورة وجه البطاقة الشخصية",
  helperText = DEFAULT_HELPER_TEXT,
  emptyPrompt = "اضغط لتصوير البطاقة أو اختيار صورة",
  error,
  disabled = false,
  enableSourceChoice = true,
  compressionOptions,
  triggerRef,
  onFileReady,
  onCompressingChange,
}: IdCardUploaderProps) {
  const triggerButtonId = useId();
  const { isInAppBrowser } = useInAppBrowser();
  const deviceInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [showNativeCameraFallback, setShowNativeCameraFallback] = useState(false);

  const {
    previewUrl,
    sizeKb: fileSizeKb,
    localError,
    isCompressing,
    setLocalError,
    handleFileSelect,
    handleClearFile,
  } = useImageUploadState({ onCompressingChange });

  const activeError = localError || error;

  const resetInputs = useCallback(() => {
    if (deviceInputRef.current) deviceInputRef.current.value = "";
    if (nativeCameraInputRef.current) nativeCameraInputRef.current.value = "";
  }, []);

  async function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!rawFile) return;
    setShowNativeCameraFallback(false);
    await handleFileSelect(rawFile, onFileReady, compressionOptions);
  }

  function handleClear() {
    resetInputs();
    setShowNativeCameraFallback(false);
    handleClearFile(onFileReady);
  }

  function handleTriggerClick() {
    if (disabled || isCompressing) return;
    setShowNativeCameraFallback(false);
    if (enableSourceChoice) {
      setShowSourceModal(true);
    } else {
      deviceInputRef.current?.click();
    }
  }

  const handleFallbackNativeCamera = useCallback((reason?: string) => {
    setShowCameraModal(false);
    setShowNativeCameraFallback(true);
    if (reason) setLocalError(reason);
    try {
      nativeCameraInputRef.current?.click();
    } catch {
      // Inline fallback button remains visible if browser blocks async click
    }
  }, [setLocalError]);

  const handleCameraCapture = useCallback(
    async (file: File) => {
      setShowCameraModal(false);
      setShowNativeCameraFallback(false);
      await handleFileSelect(file, onFileReady, compressionOptions);
    },
    [handleFileSelect, onFileReady, compressionOptions]
  );

  return (
    <div className="w-full space-y-1.5 text-start">
      <label
        htmlFor={triggerButtonId}
        className="block text-sm font-semibold text-foreground select-none"
      >
        {label}
      </label>

      <input
        ref={deviceInputRef}
        type="file"
        tabIndex={-1}
        aria-label={label}
        accept="image/*"
        disabled={disabled || isCompressing}
        onChange={handleInputChange}
        className="sr-only"
      />

      <input
        ref={nativeCameraInputRef}
        type="file"
        tabIndex={-1}
        aria-label={`${label} بالكاميرا`}
        accept="image/*"
        capture="environment"
        disabled={disabled || isCompressing}
        onChange={handleInputChange}
        className="sr-only"
      />

      <div
        className={cn(
          "rounded-[var(--radius-card)] border-2 border-dashed bg-elevated p-4 sm:p-5 text-center transition-colors",
          activeError ? "border-danger" : "border-border-strong",
          disabled && "opacity-60 cursor-not-allowed"
        )}
      >
        {isCompressing ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col items-center justify-center gap-2 py-5 text-muted-foreground"
          >
            <Loader2
              className="size-7 animate-spin motion-reduce:animate-none text-accent"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-foreground">
              جاري ضغط الصورة وتجهيزها…
            </p>
          </div>
        ) : previewUrl ? (
          <div className="space-y-3">
            <div className="relative mx-auto max-w-xs overflow-hidden rounded-xl border border-border bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="معاينة الصورة المختارة"
                width={640}
                height={360}
                onError={() => {
                  resetInputs();
                  handleClearFile(onFileReady);
                  setLocalError("تعذر عرض هذه الصورة، يرجى اختيار صورة أخرى صالحة.");
                }}
                className="max-h-52 w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {fileSizeKb !== null && (
                <span
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 rounded-full bg-action/15 px-3 py-1 text-xs font-bold text-foreground"
                >
                  <CheckCircle2
                    className="size-3.5 text-action-text shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>جاهزة للرفع</span>
                  <span dir="ltr" className="tabular-nums text-muted-foreground">
                    ({fileSizeKb} KB)
                  </span>
                </span>
              )}

              <button
                id={triggerButtonId}
                ref={triggerRef}
                type="button"
                disabled={disabled}
                onClick={handleTriggerClick}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-popover cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <RefreshCw className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>تغيير الصورة</span>
              </button>

              <button
                type="button"
                disabled={disabled}
                onClick={handleClear}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-danger/15 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
              >
                <Trash2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>إزالة الصورة</span>
              </button>
            </div>
          </div>
        ) : (
          <button
            id={triggerButtonId}
            ref={triggerRef}
            type="button"
            disabled={disabled}
            onClick={handleTriggerClick}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl py-4 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-accent/10 text-accent-text">
              <Camera className="size-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-sm font-bold text-foreground">{emptyPrompt}</span>
            <span className="text-xs text-muted-foreground leading-relaxed">{helperText}</span>
          </button>
        )}
      </div>

      {showNativeCameraFallback && !previewUrl && (
        <div className="space-y-2">
          <button
            type="button"
            disabled={disabled || isCompressing}
            onClick={() => nativeCameraInputRef.current?.click()}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-popover transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <Smartphone className="size-4 shrink-0 text-accent-text" strokeWidth={2} aria-hidden="true" />
            <span>اضغط هنا لفتح كاميرا الهاتف</span>
          </button>
          {isInAppBrowser && <InAppCameraFallbackHint />}
        </div>
      )}

      {activeError && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text leading-relaxed">
          <AlertCircle className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{activeError}</span>
        </p>
      )}

      {enableSourceChoice && (
        <>
          <ImageSourceModal
            open={showSourceModal}
            onClose={() => setShowSourceModal(false)}
            onSelectCamera={() => {
              setShowSourceModal(false);
              setShowCameraModal(true);
            }}
            onSelectDevice={() => {
              setShowSourceModal(false);
              deviceInputRef.current?.click();
            }}
          />

          <IdCardCameraModal
            open={showCameraModal}
            onClose={() => setShowCameraModal(false)}
            onCapture={handleCameraCapture}
            onFallbackNativeCamera={handleFallbackNativeCamera}
          />
        </>
      )}
    </div>
  );
}
