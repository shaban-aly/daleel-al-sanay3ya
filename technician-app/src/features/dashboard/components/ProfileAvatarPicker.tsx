"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
} from "@/components/ui";
import { buildAvatarUrl, compressImageForUpload } from "@/lib/storage";

export interface ProfileAvatarPickerProps {
  fullName: string;
  currentAvatarPath: string | null;
  disabled?: boolean;
  error?: string;
  onFileReady: (file: File | null) => void;
  onCompressingChange: (compressing: boolean) => void;
}

export function ProfileAvatarPicker({
  fullName,
  currentAvatarPath,
  disabled = false,
  error,
  onFileReady,
  onCompressingChange,
}: ProfileAvatarPickerProps) {
  const avatarInputId = useId();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sizeKb, setSizeKb] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resolvedAvatarUrl = previewUrl || buildAvatarUrl(currentAvatarPath);
  const avatarInitial = fullName.trim().charAt(0) || "ص";
  const displayError = localError || error;

  async function handleAvatarSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = event.target.files?.[0];
    event.target.value = "";
    if (!rawFile) return;

    setLocalError(null);
    setIsCompressing(true);
    onCompressingChange(true);

    const result = await compressImageForUpload(rawFile);

    setIsCompressing(false);
    onCompressingChange(false);

    if (!result.ok) {
      setLocalError(result.error);
      onFileReady(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setSizeKb(null);
      return;
    }

    const nextPreview = URL.createObjectURL(result.file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(nextPreview);
    setSizeKb(Math.max(1, Math.round(result.file.size / 1024)));
    onFileReady(result.file);
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-border bg-elevated/60 p-3.5">
      <Avatar className="size-16 border border-border-strong shrink-0">
        {resolvedAvatarUrl && (
          <AvatarImage src={resolvedAvatarUrl} alt={fullName} />
        )}
        <AvatarFallback>{avatarInitial}</AvatarFallback>
      </Avatar>

      <div className="flex-1 space-y-2 text-start">
        <input
          ref={avatarInputRef}
          id={avatarInputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled || isCompressing}
          onChange={handleAvatarSelect}
          className="sr-only"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={disabled || isCompressing}
            onClick={() => avatarInputRef.current?.click()}
            icon={
              isCompressing ? (
                <Loader2 className="size-4 animate-spin" strokeWidth={2} />
              ) : (
                <Camera className="size-4" strokeWidth={2} />
              )
            }
            className="min-h-10 px-3 text-xs"
          >
            {isCompressing ? "جاري الضغط..." : "تغيير الصورة الشخصية"}
          </Button>
          {sizeKb !== null && (
            <span dir="ltr" className="text-xs font-semibold text-action tabular-nums">
              {sizeKb} KB
            </span>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          JPG أو PNG أو WebP — تُضغط تلقائياً لأقل من 400 كيلوبايت.
        </p>

        {displayError && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {displayError}
          </p>
        )}
      </div>
    </div>
  );
}
