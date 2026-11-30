"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, Calendar, Eye, EyeOff, Star, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminReviewItem, ReviewStatus } from "../types";
import { formatReviewDate, REVIEW_STATUS_META } from "./review-config";

export interface ReviewsTableProps {
  reviews: AdminReviewItem[];
  onViewReview: (review: AdminReviewItem) => void;
  onQuickToggle: (reviewId: string, nextStatus: ReviewStatus) => void;
  processingId: string | null;
}

const StarsRow: React.FC<{ rating: number }> = ({ rating }) => (
  <div className="flex items-center gap-1">
    <div className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            "size-3.5 shrink-0",
            star <= rating
              ? "text-warning fill-warning"
              : "text-muted-foreground/30"
          )}
        />
      ))}
    </div>
    <span dir="ltr" className="text-xs font-bold text-foreground tabular-nums ms-1">
      {rating}/5
    </span>
  </div>
);

export const ReviewsTable: React.FC<ReviewsTableProps> = ({
  reviews,
  onViewReview,
  onQuickToggle,
  processingId,
}) => {
  if (reviews.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center space-y-3">
        <AlertCircle
          className="size-10 text-muted-foreground mx-auto"
          aria-hidden="true"
        />
        <h3 className="text-base font-bold text-foreground">
          لا توجد تقييمات مطابقة
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          لم يتم العثور على تقييمات مطابقة للتصفية أو كلمة البحث الحالية.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* جدول الديسكتوب */}
      <div className="hidden md:block overflow-x-auto bg-card border border-border rounded-xl shadow-xs">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th scope="col" className="py-3 px-4">
                التقييم والتعليق
              </th>
              <th scope="col" className="py-3 px-4">
                الصنايعي
              </th>
              <th scope="col" className="py-3 px-4">
                المقيّم
              </th>
              <th scope="col" className="py-3 px-4">
                الحالة
              </th>
              <th scope="col" className="py-3 px-4">
                التاريخ
              </th>
              <th scope="col" className="py-3 px-4 text-end">
                الإجراءات
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {reviews.map((review) => {
              const statusMeta = REVIEW_STATUS_META[review.status];
              const isBusy = processingId === review.id;
              const nextStatus: ReviewStatus =
                review.status === "published" ? "hidden" : "published";

              return (
                <tr
                  key={review.id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  <td className="py-3 px-4 max-w-xs space-y-1">
                    <StarsRow rating={review.rating} />
                    <p
                      className="text-xs text-muted-foreground line-clamp-2 leading-relaxed"
                      title={review.comment ?? undefined}
                    >
                      {review.comment?.trim() || "تقييم بالنجوم بدون تعليق نصي"}
                    </p>
                  </td>

                  <td className="py-3 px-4">
                    <Link
                      href={`/technicians?modal=edit&id=${review.technician_id}`}
                      className="font-bold text-foreground hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
                    >
                      {review.technician_name}
                    </Link>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-foreground">
                        {review.reviewer_name}
                      </span>
                      {review.reviewer_is_banned && (
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-danger text-on-danger">
                          محظور
                        </span>
                      )}
                    </div>
                    {review.reviewer_email && (
                      <div
                        dir="ltr"
                        className="text-xs text-muted-foreground tabular-nums mt-0.5 text-end w-fit"
                      >
                        {review.reviewer_email}
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shrink-0",
                        statusMeta.badgeClass
                      )}
                    >
                      {statusMeta.label}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                    <span dir="ltr" className="tabular-nums font-mono">
                      {formatReviewDate(review.created_at)}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-end">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onQuickToggle(review.id, nextStatus)}
                        className={cn(
                          "min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-opacity cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                          review.status === "published"
                            ? "bg-elevated text-foreground border-border-strong hover:bg-popover"
                            : "bg-action text-on-action border-transparent hover:opacity-90"
                        )}
                      >
                        {review.status === "published" ? (
                          <>
                            <EyeOff className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>إخفاء</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>إظهار</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onViewReview(review)}
                        className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>التفاصيل</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* كروت الموبايل */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {reviews.map((review) => {
          const statusMeta = REVIEW_STATUS_META[review.status];
          const isBusy = processingId === review.id;
          const nextStatus: ReviewStatus =
            review.status === "published" ? "hidden" : "published";

          return (
            <div
              key={review.id}
              className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <StarsRow rating={review.rating} />
                  <Link
                    href={`/technicians?modal=edit&id=${review.technician_id}`}
                    className="inline-block text-sm font-bold text-foreground hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
                  >
                    {review.technician_name}
                  </Link>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold shrink-0",
                    statusMeta.badgeClass
                  )}
                >
                  {statusMeta.label}
                </span>
              </div>

              <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                {review.comment?.trim() || "تقييم بالنجوم بدون تعليق نصي"}
              </p>

              <div className="text-xs text-muted-foreground flex items-center justify-between pt-2 border-t border-border gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-foreground">
                    {review.reviewer_name}
                  </span>
                  {review.reviewer_is_banned && (
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-danger text-on-danger">
                      محظور
                    </span>
                  )}
                </div>
                <span className="flex items-center gap-1">
                  <Calendar className="size-3 shrink-0" aria-hidden="true" />
                  <span dir="ltr" className="tabular-nums font-mono">
                    {formatReviewDate(review.created_at)}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onQuickToggle(review.id, nextStatus)}
                  className={cn(
                    "min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-opacity cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    review.status === "published"
                      ? "bg-elevated text-foreground border-border-strong hover:bg-popover"
                      : "bg-action text-on-action border-transparent hover:opacity-90"
                  )}
                >
                  {review.status === "published" ? (
                    <>
                      <EyeOff className="size-4 shrink-0" aria-hidden="true" />
                      <span>إخفاء</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                      <span>إظهار</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onViewReview(review)}
                  className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-accent text-on-accent hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Eye className="size-4 shrink-0" aria-hidden="true" />
                  <span>التفاصيل</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
