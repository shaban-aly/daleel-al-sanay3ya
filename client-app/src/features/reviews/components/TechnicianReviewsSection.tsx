import { MessageSquare } from "lucide-react";
import type { PublicReview, RatingBreakdownRow } from "../types";
import { RatingSummary } from "./RatingSummary";
import { ReviewForm } from "./ReviewForm";
import { ReviewCard } from "./ReviewCard";

export interface TechnicianReviewsSectionProps {
  technicianId: string;
  categorySlug?: string;
  avgRating: number;
  reviewsCount: number;
  initialReviews: PublicReview[];
  ratingBreakdown?: RatingBreakdownRow[];
}

export function TechnicianReviewsSection({
  technicianId,
  categorySlug,
  avgRating,
  reviewsCount,
  initialReviews,
  ratingBreakdown,
}: TechnicianReviewsSectionProps) {
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-section-title"
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="size-4 text-accent" aria-hidden="true" />
          <h2
            id="reviews-section-title"
            className="text-base sm:text-lg font-bold text-foreground"
          >
            تقييمات العملاء
          </h2>
        </div>

        <span
          dir="ltr"
          className="rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs font-bold text-muted-foreground tabular-nums font-mono"
        >
          {Math.max(reviewsCount, initialReviews.length)}
        </span>
      </div>

      <RatingSummary
        avgRating={avgRating}
        reviewsCount={reviewsCount}
        reviews={initialReviews}
        ratingBreakdown={ratingBreakdown}
      />

      <ReviewForm technicianId={technicianId} categorySlug={categorySlug} />

      {initialReviews.length > 0 ? (
        <div className="space-y-3 pt-1">
          {initialReviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-strong bg-elevated/40 p-6 text-center">
          <p className="text-sm font-semibold text-muted-foreground">
            كن أول من يقيّم هذا الصنايعي بعد التعامل معه.
          </p>
        </div>
      )}
    </section>
  );
}
