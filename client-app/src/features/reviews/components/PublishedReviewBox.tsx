"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Pencil, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";
import { formatArabicDate } from "@/lib/utils";
import { deleteMyReviewAction } from "../actions";
import type { OwnReview } from "../types";
import { ConfirmReviewDeleteDialog } from "./ConfirmReviewDeleteDialog";

export interface PublishedReviewBoxProps {
  review: OwnReview;
  technicianId: string;
  categorySlug?: string;
  statusMessage?: string | null;
  onEdit: () => void;
  onDeleted: (message: string) => Promise<void>;
}

export function PublishedReviewBox({
  review,
  technicianId,
  categorySlug,
  statusMessage,
  onEdit,
  onDeleted,
}: PublishedReviewBoxProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleConfirmDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteMyReviewAction({
        reviewId: review.id,
        technicianId,
        categorySlug,
      });

      if (res.error) {
        setConfirmOpen(false);
        setError(res.error);
        return;
      }

      setConfirmOpen(false);
      await onDeleted(res.success || "تم حذف التقييم بنجاح.");
    });
  };

  return (
    <div className="rounded-2xl border border-border bg-elevated p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm sm:text-base font-bold text-foreground">
          تقييمك المنشور لهذا الصنايعي
        </h3>

        <time
          dateTime={review.created_at}
          dir="ltr"
          className="text-xs text-muted-foreground tabular-nums"
        >
          {formatArabicDate(review.created_at)}
        </time>
      </div>

      <div
        className="flex items-center gap-1"
        aria-label={`التقييم ${review.rating} من 5 نجوم`}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`size-5 ${
              star <= review.rating
                ? "text-warning fill-warning"
                : "text-border-strong"
            }`}
            aria-hidden="true"
          />
        ))}
      </div>

      {review.comment ? (
        <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-line">
          {review.comment}
        </p>
      ) : (
        <p className="text-xs sm:text-sm text-muted-foreground">
          تقييم بالنجوم بدون تعليق
        </p>
      )}

      {statusMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-action/40 bg-action/15 p-3 text-xs font-semibold text-foreground"
        >
          <CheckCircle2
            className="size-4 shrink-0 mt-0.5 text-action"
            aria-hidden="true"
          />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <Button
          type="button"
          variant="secondary"
          disabled={isPending}
          onClick={onEdit}
          icon={<Pencil className="size-4" />}
          className="min-h-11 px-4 text-sm"
        >
          تعديل التقييم
        </Button>

        <Button
          type="button"
          variant="danger"
          disabled={isPending}
          onClick={() => setConfirmOpen(true)}
          icon={<Trash2 className="size-4" />}
          className="min-h-11 px-4 text-sm"
        >
          حذف
        </Button>
      </div>

      <ConfirmReviewDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleConfirmDelete}
        isDeleting={isPending}
      />
    </div>
  );
}
