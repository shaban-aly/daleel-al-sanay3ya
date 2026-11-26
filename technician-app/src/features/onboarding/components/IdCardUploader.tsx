"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Camera, CheckCircle2, Loader2, RefreshCw, AlertCircle } from "lucide-react";
import { compressImageForUpload } from "@/lib/storage";
import { cn } from "@/lib/utils";

export interface IdCardUploaderProps {
  label?: string;
  helperText?: string;
  emptyPrompt?: string;
  error?: string;
  disabled?: boolean;
  onFileReady: (file: File | null) => void;
  onCompressingChange?: (compressing: boolean) => void;
}

export function IdCardUploader({
  label = "صورة وجه البطاقة الشخصية",
  helperText = "JPG أو PNG أو WebP — تُضغط تلقائياً لأقل من 400 كيلوبايت",
  emptyPrompt = "اضغط لتصوير البطاقة أو اختيار صورة",
  error,
  disabled = false,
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
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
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
          <div className="flex flex-col items-center justify-center gap-2 py-5 text-muted-foreground">
            <Loader2 className="size-7 animate-spin text-accent" strokeWidth={2} aria-hidden="true" />
            <p className="text-sm font-semibold text-foreground">جاري ضغط الصورة وتجهيزها...</p>
          </div>
        ) : previewUrl ? (
          <div className="space-y-3">
            <div className="relative mx-auto max-w-xs overflow-hidden rounded-xl border border-border bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="معاينة الصورة المختارة"
                className="max-h-52 w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {fileSizeKb !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-action/15 px-3 py-1 text-xs font-bold text-foreground">
                  <CheckCircle2 className="size-3.5 text-action shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>جاهزة للرفع</span>
                  <span dir="ltr" className="tabular-nums text-muted-foreground">
                    ({fileSizeKb} KB)
                  </span>
                </span>
              )}

              <button
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-popover cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>تغيير الصورة</span>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 py-4 cursor-pointer disabled:cursor-not-allowed"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
              <Camera className="size-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-sm font-bold text-foreground">{emptyPrompt}</span>
            <span className="text-xs text-muted-foreground leading-relaxed">{helperText}</span>
          </button>
        )}
      </div>

      {activeError && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger leading-relaxed">
          <AlertCircle className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{activeError}</span>
        </p>
      )}
    </div>
  );
}
