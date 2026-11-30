import { Star } from "lucide-react";
import type { PublicReview, RatingBreakdownRow } from "../types";

export interface RatingSummaryProps {
  avgRating: number;
  reviewsCount: number;
  reviews: PublicReview[];
  ratingBreakdown?: RatingBreakdownRow[];
}

export function RatingSummary({
  avgRating,
  reviewsCount,
  reviews,
  ratingBreakdown,
}: RatingSummaryProps) {
  const breakdownMap = new Map<number, number>();
  let breakdownTotal = 0;
  let breakdownWeightedSum = 0;

  if (ratingBreakdown && ratingBreakdown.length > 0) {
    for (const row of ratingBreakdown) {
      const stars = Number(row.rating);
      const count = Math.max(0, Number(row.review_count) || 0);
      if (stars >= 1 && stars <= 5) {
        breakdownMap.set(stars, (breakdownMap.get(stars) ?? 0) + count);
        breakdownTotal += count;
        breakdownWeightedSum += stars * count;
      }
    }
  }

  const useBreakdown =
    Boolean(ratingBreakdown && ratingBreakdown.length > 0) &&
    (breakdownTotal > 0 || reviews.length === 0);

  const effectiveCount = Math.max(
    reviewsCount,
    useBreakdown ? breakdownTotal : 0,
    reviews.length
  );
  const effectiveAvg =
    reviewsCount > 0
      ? Number(avgRating)
      : useBreakdown && breakdownTotal > 0
      ? breakdownWeightedSum / breakdownTotal
      : reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

  const distributionBase = useBreakdown
    ? breakdownTotal
    : reviews.length;

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = useBreakdown
      ? breakdownMap.get(stars) ?? 0
      : reviews.filter((r) => r.rating === stars).length;
    const percentage =
      distributionBase > 0 ? Math.round((count / distributionBase) * 100) : 0;
    return { stars, count, percentage };
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center rounded-2xl border border-border bg-elevated p-4 sm:p-5">
      {/* المتوسط العام */}
      <div className="sm:col-span-4 flex flex-col items-center justify-center text-center sm:border-e sm:border-border sm:pe-4">
        <div
          dir="ltr"
          className="text-3xl sm:text-4xl font-extrabold text-foreground tabular-nums font-mono"
        >
          {effectiveCount > 0 ? effectiveAvg.toFixed(1) : "0.0"}
        </div>

        <div
          className="mt-1.5 flex items-center gap-0.5"
          aria-label={`متوسط التقييم ${effectiveAvg.toFixed(1)} من 5`}
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`size-4 ${
                star <= Math.round(effectiveAvg)
                  ? "text-warning fill-warning"
                  : "text-border-strong"
              }`}
              aria-hidden="true"
            />
          ))}
        </div>

        <p className="mt-1.5 text-xs font-semibold text-muted-foreground">
          {effectiveCount > 0 ? (
            <>
              بناءً على{" "}
              <span dir="ltr" className="font-bold text-foreground tabular-nums font-mono">
                {effectiveCount}
              </span>{" "}
              {effectiveCount === 1 ? "تقييم" : "تقييمات"}
            </>
          ) : (
            "لا توجد تقييمات بعد"
          )}
        </p>
      </div>

      {/* توزيع النجوم */}
      <div className="sm:col-span-8 space-y-2">
        {distribution.map((row) => (
          <div key={row.stars} className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex w-10 shrink-0 items-center justify-end gap-1 font-bold text-foreground">
              <span dir="ltr" className="tabular-nums font-mono">
                {row.stars}
              </span>
              <Star
                className="size-3.5 text-warning fill-warning"
                aria-hidden="true"
              />
            </span>

            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-card border border-border">
              <div
                className="h-full rounded-full bg-warning transition-all duration-300"
                style={{ width: `${row.percentage}%` }}
              />
            </div>

            <span
              dir="ltr"
              className="w-8 shrink-0 text-end font-mono text-muted-foreground tabular-nums"
            >
              {row.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
