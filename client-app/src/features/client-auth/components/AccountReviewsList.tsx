"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, Trash2, ExternalLink, MessageSquare } from "lucide-react";
import { formatArabicDate } from "@/lib/utils";
import { ConfirmReviewDeleteDialog } from "@/features/reviews";
import { deleteMyReviewAction } from "@/features/reviews/actions";
import type { ClientReviewSummary } from "../types";

export interface AccountReviewsListProps {
  reviews: ClientReviewSummary[];
  isBanned?: boolean;
}

export function AccountReviewsList({
  reviews,
  isBanned = false,
}: AccountReviewsListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [reviewToDelete, setReviewToDelete] =
    useState<ClientReviewSummary | null>(null);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const visibleReviews = reviews.filter((r) => !deletedIds.includes(r.id));

  const handleConfirmDelete = () => {
    if (!reviewToDelete) return;
    const targetReview = reviewToDelete;
    setError(null);

    startTransition(async () => {
      const res = await deleteMyReviewAction({
        reviewId: targetReview.id,
        technicianId: targetReview.technician_id,
      });

      setReviewToDelete(null);
      if (res.error) {
        setError(res.error);
        return;
      }
      setDeletedIds((prev) =>
        prev.includes(targetReview.id) ? prev : [...prev, targetReview.id]
      );
      router.refresh();
    });
  };

  return (
    <section
      aria-labelledby="account-reviews-heading"
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--card-shadow)] space-y-4"
    >
      <div className="flex items-center justify-between border-b border-border pb-3.5">
        <div className="flex items-center gap-2">
          <MessageSquare className="size-5 text-accent" aria-hidden="true" />
          <h2
            id="account-reviews-heading"
            className="text-base sm:text-lg font-bold text-foreground"
          >
            تقييماتي (<span dir="ltr" className="tabular-nums">{visibleReviews.length}</span>)
          </h2>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-semibold text-danger">
          {error}
        </p>
      )}

      {visibleReviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong bg-elevated/60 p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-foreground">
            لم تقم بإضافة أي تقييمات حتى الآن
          </p>
          <p className="text-xs text-muted-foreground">
            يمكنك زيارة صفحة أي صنايعي تعاملت معه وإضافة تقييمك لمساعدة أهالي السويس.
          </p>
          <div className="pt-1">
            <Link
              href="/categories"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 py-2 text-xs font-bold text-on-accent hover:opacity-90 transition-opacity"
            >
              تصفح الصنايعية
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleReviews.map((review) => {
            const isDeletingThis =
              isPending && reviewToDelete?.id === review.id;
            return (
              <article
                key={review.id}
                className="rounded-xl border border-border bg-elevated p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <Link
                      href={`/technicians/${review.technician_id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground hover:text-accent transition-colors"
                    >
                      <span>{review.technician_name}</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {review.technician_category}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        review.status === "published"
                          ? "bg-action text-on-action"
                          : "bg-danger text-on-danger"
                      }`}
                    >
                      {review.status === "published" ? "منشور" : "مخفي إدارياً"}
                    </span>

                    {!isBanned && review.status === "published" && (
                      <button
                        type="button"
                        disabled={isDeletingThis || isPending}
                        onClick={() => setReviewToDelete(review)}
                        aria-label={`حذف تقييم ${review.technician_name}`}
                        className="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:border-danger hover:text-danger transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`التقييم ${review.rating} من 5 نجوم`}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`size-4 ${
                          star <= review.rating
                            ? "text-warning fill-warning"
                            : "text-border-strong"
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <time
                    dateTime={review.created_at}
                    className="text-xs text-muted-foreground tabular-nums"
                  >
                    {formatArabicDate(review.created_at)}
                  </time>
                </div>

                {review.comment && (
                  <p className="text-xs sm:text-sm text-foreground leading-relaxed">
                    {review.comment}
                  </p>
                )}

                {review.status === "hidden" && review.hidden_reason && (
                  <p className="text-xs font-semibold text-danger">
                    سبب الإخفاء: {review.hidden_reason}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ConfirmReviewDeleteDialog
        open={Boolean(reviewToDelete)}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setReviewToDelete(null);
          }
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={isPending}
        targetLabel={reviewToDelete?.technician_name}
      />
    </section>
  );
}
