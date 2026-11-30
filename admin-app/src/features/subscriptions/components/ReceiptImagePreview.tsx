"use client";

import * as React from "react";
import { AlertCircle, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";
import { getSignedReceiptUrlAction } from "../actions";

export interface ReceiptImagePreviewProps {
  requestId: string;
  receiptPath: string;
  retryCount?: number;
  onRetry?: () => void;
}

export const ReceiptImagePreview: React.FC<ReceiptImagePreviewProps> = ({
  requestId,
  receiptPath,
  retryCount = 0,
  onRetry,
}) => {
  const [fetchResult, setFetchResult] = React.useState<{
    key: string;
    url: string | null;
    error: string | null;
  } | null>(null);

  const receiptKey = receiptPath
    ? `${requestId}:${receiptPath}:${retryCount}`
    : null;
  const isCurrentImage = Boolean(receiptKey && fetchResult?.key === receiptKey);
  const imageUrl = isCurrentImage ? (fetchResult?.url ?? null) : null;
  const imageError = isCurrentImage ? (fetchResult?.error ?? null) : null;
  const isLoadingImage = Boolean(receiptKey && !isCurrentImage);

  React.useEffect(() => {
    if (!receiptKey || !receiptPath) return;

    let isMounted = true;
    getSignedReceiptUrlAction(receiptPath)
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          setFetchResult({ key: receiptKey, url: res.data, error: null });
        } else {
          setFetchResult({
            key: receiptKey,
            url: null,
            error:
              (!res.success ? res.error : null) || "تعذر تحميل صورة الإيصال",
          });
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setFetchResult({
          key: receiptKey,
          url: null,
          error: "حدث خطأ أثناء تحميل صورة الإيصال",
        });
      });

    return () => {
      isMounted = false;
    };
  }, [receiptKey, receiptPath]);

  return (
    <div className="relative border-2 border-dashed border-border-strong rounded-xl bg-elevated/40 min-h-56 flex flex-col items-center justify-center p-3 overflow-hidden">
      {isLoadingImage && (
        <div className="flex flex-col items-center gap-2 text-muted-foreground py-8">
          <Loader2
            className="size-8 animate-spin motion-reduce:animate-none text-accent"
            aria-hidden="true"
          />
          <p className="text-xs">جاري تحميل صورة الإيصال بأمان...</p>
        </div>
      )}

      {imageError && !isLoadingImage && (
        <div className="flex flex-col items-center gap-3 bg-danger/10 border border-danger/30 rounded-xl px-4 py-4 text-foreground text-center">
          <AlertCircle className="size-8 text-danger" aria-hidden="true" />
          <p className="text-xs font-bold">{imageError}</p>
          {onRetry && (
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              icon={<RefreshCw className="size-3.5" aria-hidden="true" />}
              className="min-h-10 px-3.5 py-2 text-xs"
            >
              إعادة المحاولة
            </Button>
          )}
        </div>
      )}

      {imageUrl && !isLoadingImage && (
        <div className="space-y-2 w-full flex flex-col items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="إيصال السداد"
            className="max-h-72 w-auto max-w-full rounded-lg object-contain border border-border shadow-xs"
          />
          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline pt-1"
          >
            <span>فتح الصورة بالحجم الكامل في نافذة جديدة</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
};
