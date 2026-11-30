"use client";

import * as React from "react";
import Link from "next/link";
import { Star, ArrowUpRight } from "lucide-react";
import type { OverviewRecentReview } from "../types";

export interface OverviewRecentReviewsCardProps {
  reviews: OverviewRecentReview[];
}

export const OverviewRecentReviewsCard: React.FC<
  OverviewRecentReviewsCardProps
> = ({ reviews }) => {
  return (
    <div className="h-full flex flex-col justify-between bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 sm:p-5">
      <div className="space-y-3">
        {/* الترويسة */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-8 rounded-lg bg-warning/15 text-warning border border-warning/25 flex items-center justify-center shrink-0">
              <Star className="size-4" aria-hidden="true" />
            </div>
            <h2 className="text-sm sm:text-base font-bold text-foreground truncate">
              أحدث التقييمات
            </h2>
          </div>

          <Link
            href="/reviews"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>عرض الكل</span>
            <ArrowUpRight
              className="size-3.5 rtl:-scale-x-100"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* قائمة أحدث التقييمات */}
        {reviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-elevated/40 px-4 py-8 text-center text-xs text-muted-foreground">
            لا توجد تقييمات مسجلة حالياً
          </div>
        ) : (
          <div className="space-y-2">
            {reviews.map((review) => (
              <Link
                key={review.id}
                href={`/reviews?modal=view&id=${review.id}`}
                className="rounded-xl border border-border bg-elevated/60 hover:bg-elevated hover:border-border-strong px-3 py-2.5 block space-y-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-foreground truncate min-w-0 flex-1 text-start">
                    {review.technicianName}
                  </p>
                  <div className="shrink-0 flex items-center gap-1.5">
                    {review.status === "hidden" && (
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-warning text-on-warning">
                        مخفي
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-card border border-border">
                      <Star
                        className="size-3.5 text-warning fill-warning shrink-0"
                        aria-hidden="true"
                      />
                      <span
                        dir="ltr"
                        className="text-xs font-bold text-foreground tabular-nums"
                      >
                        {review.rating}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <p className="line-clamp-1 min-w-0 flex-1 text-start">
                    {review.comment ?? "تقييم بدون تعليق نصي"}
                  </p>
                  <span className="shrink-0 font-semibold max-w-28 truncate">
                    {review.reviewerName}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
