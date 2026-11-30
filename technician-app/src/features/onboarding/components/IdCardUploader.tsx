"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Camera, CheckCircle2, Loader2, RefreshCw, AlertCircle, Trash2 } from "lucide-react";
import { compressImageForUpload } from "@/lib/image-compression";
import { cn } from "@/lib/utils";

export interface IdCardUploaderProps {
  label?: string;
  helperText?: ReactNode;
  emptyPrompt?: string;
  error?: string;
  disabled?: boolean;
  capture?: "environment" | "user" | false;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  onFileReady: (file: File | null) => void;
  onCompressingChange?: (compressing: boolean) => void;
}

const DEFAULT_HELPER_TEXT = (
  <>
    <span dir="ltr" translate="no">
      JPG
    </span>{" "}
    أو{" "}
    <span dir="ltr" translate="no">
      PNG
    </span>{" "}
    أو{" "}
    <span dir="ltr" translate="no">
      WebP
    </span>{" "}
    — تُضغط تلقائياً لأقل من 400 كيلوبايت
  </>
);

export function IdCardUploader({
  label = "صورة وجه البطاقة الشخصية",
  helperText = DEFAULT_HELPER_TEXT,
  emptyPrompt = "اضغط لتصوير البطاقة أو اختيار صورة",
  error,
  disabled = false,
  capture = "environment",
  triggerRef,
  onFileReady,
  onCompressingChange,
}: IdCardUploaderProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileSizeKb, setFileSizeKb] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const activeError = localError || error;

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = event.target.files?.[0];
    event.target.value = "";
    if (!rawFile) return;

    setLocalError(null);
    setIsCompressing(true);
    onCompressingChange?.(true);

    const result = await compressImageForUpload(rawFile);

    setIsCompressing(false);
    onCompressingChange?.(false);

    if (!result.ok) {
      setLocalError(result.error);
      onFileReady(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setFileSizeKb(null);
      return;
    }

    const nextPreview = URL.createObjectURL(result.file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(nextPreview);
    setFileSizeKb(Math.max(1, Math.round(result.file.size / 1024)));
    onFileReady(result.file);
  }

  function handleClearFile() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setFileSizeKb(null);
    setLocalError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onFileReady(null);
  }

  return (
    <div className="w-full space-y-1.5 text-start">
      <label
        htmlFor={inputId}
        className="block text-sm font-semibold text-foreground select-none"
      >
        {label}
      </label>

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        tabIndex={-1}
        accept={capture === false ? "image/*" : "image/jpeg,image/png,image/webp"}
        {...(capture !== false ? { capture } : {})}
        disabled={disabled || isCompressing}
        onChange={handleFileSelect}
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
                  if (previewUrl) URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                  setFileSizeKb(null);
                  setLocalError("تعذر عرض هذه الصورة، يرجى اختيار صورة أخرى صالحة.");
                  if (fileInputRef.current) fileInputRef.current.value = "";
                  onFileReady(null);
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
                  <CheckCircle2 className="size-3.5 text-action-text shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>جاهزة للرفع</span>
                  <span dir="ltr" className="tabular-nums text-muted-foreground">
                    ({fileSizeKb} KB)
                  </span>
                </span>
              )}

              <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-popover cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <RefreshCw className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>تغيير الصورة</span>
              </button>

              <button
                type="button"
                disabled={disabled}
                onClick={handleClearFile}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-danger/15 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
              >
                <Trash2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>إزالة الصورة</span>
              </button>
            </div>
          </div>
        ) : (
          <button
            ref={triggerRef}
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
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

      {activeError && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text leading-relaxed">
          <AlertCircle className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{activeError}</span>
        </p>
      )}
    </div>
  );
}
