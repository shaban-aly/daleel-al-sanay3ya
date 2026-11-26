import { Flag, MessageSquare, Star } from "lucide-react";
import { Card } from "@/components/ui";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatArabicFullDate } from "@/lib/utils";
import type { PublicReviewItem } from "../types";
import { buildReviewReportWhatsAppUrl } from "./ShareProfileButton";

export interface ReviewsReadOnlyListProps {
  reviews: PublicReviewItem[];
  avgRating: number;
  reviewsCount: number;
  technicianId: string;
  technicianName: string;
  clientAppUrl: string;
}

export function ReviewsReadOnlyList({
  reviews,
  avgRating,
  reviewsCount,
  technicianId,
  technicianName,
  clientAppUrl,
}: ReviewsReadOnlyListProps) {
  return (
    <Card className="p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 text-start">
          <h2 className="text-lg font-bold text-foreground">
            تقييمات العملاء المنشورة
          </h2>
          <p className="text-xs text-muted-foreground">
            عرض التقييمات الظاهرة في ملفك، مع إمكانية الإبلاغ عن أي تقييم مخالف للإدارة.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-border bg-elevated px-3 py-2">
          <Star
            className="size-4 text-warning fill-warning shrink-0"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span dir="ltr" className="text-sm font-bold text-foreground tabular-nums">
            {avgRating.toFixed(1)}
          </span>
          <span className="text-xs text-muted-foreground">
            (
            <span dir="ltr" className="tabular-nums">
              {reviewsCount}
            </span>{" "}
            تقييم)
          </span>
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-xl border border-border bg-elevated p-6 text-center space-y-2">
          <MessageSquare
            className="mx-auto size-7 text-muted-foreground"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="text-sm font-bold text-foreground">
            لا توجد تقييمات منشورة حتى الآن
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            عند إكمال أعمال مع العملاء يمكنك مشاركة رابط صفحتك معهم لإضافة تقييمهم.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((review) => {
            const reportUrl = buildReviewReportWhatsAppUrl({
              adminPhone: ADMIN_WHATSAPP_NUMBER,
              technicianName,
              technicianId,
              reviewId: review.id,
              rating: review.rating,
              clientAppUrl,
            });

            return (
              <li
                key={review.id}
                className="rounded-xl border border-border bg-elevated p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5 text-start">
                    <p className="text-sm font-bold text-foreground">
                      {review.reviewer_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span dir="ltr" className="tabular-nums">
                        {formatArabicFullDate(review.created_at)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1 rounded-full bg-card px-2.5 py-1 border border-border">
                    <Star
                      className="size-3.5 text-warning fill-warning shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span dir="ltr" className="text-xs font-bold text-foreground tabular-nums">
                      {review.rating} / 5
                    </span>
                  </div>
                </div>

                {review.comment && (
                  <p className="text-sm text-foreground leading-relaxed">
                    {review.comment}
                  </p>
                )}

                {reportUrl && (
                  <div className="flex justify-end pt-1">
                    <a
                      href={reportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-danger hover:border-danger/40 transition-colors"
                    >
                      <Flag className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>الإبلاغ عن تقييم</span>
                    </a>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
