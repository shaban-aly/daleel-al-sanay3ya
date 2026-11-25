import { Star } from "lucide-react";
import { formatArabicDate } from "@/lib/utils";
import type { PublicReview } from "../types";

export interface ReviewCardProps {
  review: PublicReview;
}

export function ReviewCard({ review }: ReviewCardProps) {
  const initial = review.reviewer_name
    ? review.reviewer_name.trim().charAt(0)
    : "ع";
  const dateLabel = formatArabicDate(review.created_at);

  return (
    <article className="rounded-2xl border border-border bg-elevated/70 p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent text-sm font-bold"
          >
            {initial}
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-foreground">
              {review.reviewer_name}
            </h3>
            <div
              className="mt-0.5 flex items-center gap-0.5"
              aria-label={`التقييم ${review.rating} من 5 نجوم`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`size-3.5 ${
                    star <= review.rating
                      ? "text-warning fill-warning"
                      : "text-border-strong"
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>
        </div>

        {dateLabel && (
          <time
            dateTime={review.created_at}
            dir="ltr"
            className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums"
          >
            {dateLabel}
          </time>
        )}
      </div>

      {review.comment && (
        <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-line text-start">
          {review.comment}
        </p>
      )}
    </article>
  );
}
