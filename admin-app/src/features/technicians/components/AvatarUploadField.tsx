"use client";

import * as React from "react";
import { UploadCloud, X } from "lucide-react";
import { validateImageFile } from "@/lib/storage";

export interface AvatarUploadFieldProps {
  avatarPreview: string | null;
  onSelectFile: (file: File) => void;
  onRemove: () => void;
  onError?: (err: string) => void;
  disabled?: boolean;
}

export const AvatarUploadField: React.FC<AvatarUploadFieldProps> = ({
  avatarPreview,
  onSelectFile,
  onRemove,
  onError,
  disabled = false,
}) => {
  const inputId = React.useId();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so selecting the same file again triggers onChange
    e.currentTarget.value = "";

    const validation = validateImageFile(file);
    if (!validation.ok) {
      onError?.(validation.error);
      return;
    }

    onSelectFile(file);
  };

  const handleRemove = () => {
    onRemove();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-1.5 text-start">
      <p className="block text-sm font-semibold text-foreground select-none">
        الصورة الشخصية (اختيارية)
      </p>
      <div className="flex items-center gap-3">
        {avatarPreview ? (
          <div className="relative size-16 rounded-full border border-border overflow-hidden bg-elevated shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatarPreview}
              alt="معاينة الصورة"
              className="size-full object-cover"
            />
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled}
              className="absolute inset-0 bg-popover/90 flex items-center justify-center text-foreground opacity-0 hover:opacity-100 transition-opacity cursor-pointer focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              title="حذف الصورة"
              aria-label="حذف الصورة الشخصية المختارة"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="size-16 rounded-full border-2 border-dashed border-border-strong flex items-center justify-center bg-elevated/50 text-muted-foreground shrink-0">
            <UploadCloud className="size-6" aria-hidden="true" />
          </div>
        )}
        <div className="flex-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={disabled}
            className="hidden"
            id={inputId}
          />
          <label
            htmlFor={inputId}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="min-h-11 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-elevated hover:bg-popover border border-border-strong text-foreground cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <UploadCloud className="size-4 text-accent" aria-hidden="true" />
            <span>{avatarPreview ? "تغيير الصورة" : "رفع صورة بروفايل"}</span>
          </label>
          <p className="text-[11px] text-muted-foreground mt-1">
            تدعم صيغ JPG و PNG و WebP مع ضغط فوري تلقائي قبل الرفع
          </p>
        </div>
      </div>
    </div>
  );
};
