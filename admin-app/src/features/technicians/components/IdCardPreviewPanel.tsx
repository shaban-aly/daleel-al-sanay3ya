"use client";

import * as React from "react";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  FileText,
  UserCheck,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui";

export interface IdCardPreviewPanelProps {
  fullName: string;
  hasIdCard: boolean;
  isLoadingImage: boolean;
  imageUrl: string | null;
  imageError: string | null;
  onRetry?: () => void;
}

export const IdCardPreviewPanel: React.FC<IdCardPreviewPanelProps> = ({
  fullName,
  hasIdCard,
  isLoadingImage,
  imageUrl,
  imageError,
  onRetry,
}) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
        <FileText className="size-4 text-accent shrink-0" aria-hidden="true" />
        <span>مستند التحقق من الهوية:</span>
      </span>
      {imageUrl && (
        <a
          href={imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-accent hover:underline flex items-center gap-1"
        >
          <span>فتح بالحجم الكامل</span>
          <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
        </a>
      )}
    </div>

    <div className="relative w-full min-h-[180px] max-h-[380px] bg-card border border-border rounded-xl overflow-hidden flex items-center justify-center p-4">
      {!hasIdCard ? (
        <div className="flex flex-col items-center justify-center text-center p-6 space-y-2">
          <div className="size-12 rounded-full bg-accent/15 text-accent flex items-center justify-center">
            <UserCheck className="size-6" aria-hidden="true" />
          </div>
          <h4 className="text-sm font-bold text-foreground">
            تم التوثيق إدارياً
          </h4>
          <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
            تم التوثيق إدارياً — لا توجد بطاقة مرفوعة لهذا الحساب
          </p>
        </div>
      ) : isLoadingImage ? (
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <Loader2
            className="size-8 animate-spin motion-reduce:animate-none text-accent"
            aria-hidden="true"
          />
          <span className="text-xs">جاري تجهيز وتحميل صورة البطاقة بأمان...</span>
        </div>
      ) : imageError ? (
        <div className="flex flex-col items-center gap-2.5 text-foreground p-4 text-center">
          <AlertCircle className="size-8 text-danger" aria-hidden="true" />
          <span className="text-xs font-medium">{imageError}</span>
          {onRetry && (
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              icon={<RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />}
              className="min-h-10 text-xs px-3 text-foreground"
            >
              إعادة المحاولة
            </Button>
          )}
        </div>
      ) : imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={`بطاقة الرقم القومي لـ ${fullName}`}
          loading="lazy"
          className="max-h-[360px] w-auto max-w-full object-contain rounded-lg shadow-xs"
        />
      ) : (
        <div className="text-xs text-muted-foreground">
          لا توجد صورة بطاقة مسجلة
        </div>
      )}
    </div>
  </div>
);
