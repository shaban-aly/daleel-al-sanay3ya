"use client";

import * as React from "react";
import Link from "next/link";
import { Star, User, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminReviewItem } from "../types";
import { formatReviewDate, REVIEW_STATUS_META } from "./review-config";

export interface ReviewSummaryCardProps {
  review: AdminReviewItem;
}

export const ReviewSummaryCard: React.FC<ReviewSummaryCardProps> = ({
  review,
}) => {
  const statusMeta = REVIEW_STATUS_META[review.status];

  return (
    <div className="bg-elevated border border-border-strong rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={cn(
                  "size-4 shrink-0",
                  star <= review.rating
                    ? "text-warning fill-warning"
                    : "text-muted-foreground/30"
                )}
                aria-hidden="true"
              />
            ))}
            <span
              dir="ltr"
              className="text-sm font-bold text-foreground tabular-nums ms-1"
            >
              {review.rating}/5
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <Wrench className="size-4 text-accent shrink-0" aria-hidden="true" />
            <Link
              href={`/technicians?modal=edit&id=${review.technician_id}`}
              className="hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
            >
              {review.technician_name}
            </Link>
          </div>
        </div>

        <span
          className={cn(
            "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shrink-0",
            statusMeta.badgeClass
          )}
        >
          {statusMeta.label}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <User className="size-3.5 shrink-0" aria-hidden="true" />
          <span>المقيّم:</span>
          {!review.reviewer_is_deleted && review.reviewer_email ? (
            <Link
              href={`/users?q=${encodeURIComponent(review.reviewer_email)}`}
              className="font-bold text-foreground hover:text-accent hover:underline break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
            >
              {review.reviewer_name}
            </Link>
          ) : (
            <span className="font-bold text-foreground break-words">
              {review.reviewer_name}
            </span>
          )}
          {review.reviewer_is_banned && (
            <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-danger text-on-danger">
              محظور
            </span>
          )}
        </div>
        {review.reviewer_email && (
          <div className="sm:text-end min-w-0 truncate">
            {!review.reviewer_is_deleted ? (
              <Link
                href={`/users?q=${encodeURIComponent(review.reviewer_email)}`}
                dir="ltr"
                title={review.reviewer_email}
                className="tabular-nums font-mono text-foreground hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
              >
                {review.reviewer_email}
              </Link>
            ) : (
              <span
                dir="ltr"
                title={review.reviewer_email}
                className="tabular-nums font-mono text-foreground"
              >
                {review.reviewer_email}
              </span>
            )}
          </div>
        )}
        <div>
          تاريخ التقييم:{" "}
          <span dir="ltr" className="font-mono tabular-nums text-foreground">
            {formatReviewDate(review.created_at)}
          </span>
        </div>
        <div className="sm:text-end">
          آخر تحديث:{" "}
          <span dir="ltr" className="font-mono tabular-nums text-foreground">
            {formatReviewDate(review.updated_at)}
          </span>
        </div>
      </div>
    </div>
  );
};
