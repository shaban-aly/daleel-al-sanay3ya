"use client";

import { useId, useRef } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { buildAvatarUrl } from "@/lib/storage";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Button } from "./Button";
import { useImageUploadState } from "./useImageUploadState";

export interface AvatarPickerProps {
  fullName: string;
  currentAvatarPath?: string | null;
  label?: string;
  buttonLabel?: string;
  disabled?: boolean;
  error?: string;
  vertical?: boolean;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  onFileReady: (file: File | null) => void;
  onCompressingChange: (compressing: boolean) => void;
}

export function AvatarPicker({
  fullName,
  currentAvatarPath = null,
  label,
  buttonLabel = "تغيير الصورة الشخصية",
  disabled = false,
  error,
  vertical = false,
  triggerRef,
  onFileReady,
  onCompressingChange,
}: AvatarPickerProps) {
  const avatarInputId = useId();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const {
    previewUrl,
    sizeKb,
    localError,
    isCompressing,
    setLocalError,
    handleFileSelect,
    handleClearFile,
  } = useImageUploadState({ onCompressingChange });

  const resolvedAvatarUrl = previewUrl || buildAvatarUrl(currentAvatarPath);
  const avatarInitial = fullName.trim().charAt(0) || "ص";
  const displayError = localError || error;

  function handleClearSelected() {
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    handleClearFile(onFileReady);
  }

  async function handleAvatarSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = event.target.files?.[0] ?? null;
    event.target.value = "";
    await handleFileSelect(rawFile, onFileReady);
  }

  function handlePreviewError() {
    if (!previewUrl) return;
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    handleClearFile(onFileReady);
    setLocalError("تعذر عرض هذه الصورة، يرجى اختيار صورة أخرى صالحة.");
  }

  const pickerBody = (
    <div
      className={
        vertical
          ? "flex flex-col items-center text-center gap-3.5"
          : "flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-border bg-elevated/60 p-3.5"
      }
    >
      <Avatar className={`${vertical ? "size-24" : "size-16"} border border-border-strong shrink-0`}>
        {resolvedAvatarUrl && (
          <AvatarImage
            src={resolvedAvatarUrl}
            alt={fullName || "الصورة الشخصية"}
            onError={handlePreviewError}
          />
        )}
        <AvatarFallback className={vertical ? "text-xl" : undefined}>{avatarInitial}</AvatarFallback>
      </Avatar>

      <div
        className={`flex-1 space-y-2 ${vertical ? "text-center w-full" : "text-start"}`}
      >
        <input
          ref={avatarInputRef}
          id={avatarInputId}
          type="file"
          tabIndex={-1}
          aria-label={label || buttonLabel}
          accept="image/*"
          disabled={disabled || isCompressing}
          onChange={handleAvatarSelect}
          className="sr-only"
        />

        <div
          className={`flex flex-wrap items-center gap-2 ${
            vertical ? "justify-center" : ""
          }`}
        >
          <Button
            ref={triggerRef}
            type="button"
            variant="secondary"
            disabled={disabled || isCompressing}
            onClick={() => avatarInputRef.current?.click()}
            icon={
              isCompressing ? (
                <Loader2
                  className="size-4 animate-spin motion-reduce:animate-none"
                  strokeWidth={2}
                />
              ) : (
                <Camera className="size-4" strokeWidth={2} />
              )
            }
            className="min-h-11 px-3.5 text-xs"
          >
            {isCompressing ? "جاري الضغط…" : buttonLabel}
          </Button>
          {previewUrl && (
            <Button
              type="button"
              variant="secondary"
              disabled={disabled || isCompressing}
              onClick={handleClearSelected}
              icon={<Trash2 className="size-3.5 text-danger-text" strokeWidth={2} />}
              className="min-h-11 px-3 text-xs text-danger-text border-danger/30 hover:bg-danger/10"
            >
              إزالة الصورة المختارة
            </Button>
          )}
          {isCompressing && (
            <span role="status" aria-live="polite" className="sr-only">
              جاري ضغط الصورة الشخصية وتجهيزها…
            </span>
          )}
          {sizeKb !== null && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1 text-xs font-semibold text-action-text"
            >
              <span>جاهزة للرفع</span>
              <span dir="ltr" className="tabular-nums">
                ({sizeKb} KB)
              </span>
            </span>
          )}
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          <span dir="ltr" translate="no">JPG</span> أو{" "}
          <span dir="ltr" translate="no">PNG</span> أو{" "}
          <span dir="ltr" translate="no">WebP</span> — تُضغط تلقائياً لأقل من{" "}
          <span dir="ltr" className="tabular-nums">400</span> كيلوبايت.
        </p>

        {displayError && (
          <p role="alert" className="text-xs font-semibold text-danger-text">
            {displayError}
          </p>
        )}
      </div>
    </div>
  );

  if (!label) return pickerBody;

  return (
    <div className="w-full space-y-1.5 text-start">
      <label
        htmlFor={avatarInputId}
        className="block text-sm font-semibold text-foreground select-none"
      >
        {label}
      </label>
      {pickerBody}
    </div>
  );
}
