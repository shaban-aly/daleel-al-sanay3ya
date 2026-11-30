import Link from "next/link";
import { Flag, MessageSquare, Star } from "lucide-react";
import { Card } from "@/components/ui";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatArabicFullDate } from "@/lib/utils";
import { formatMetricNumber } from "../analytics";
import { buildReviewReportWhatsAppUrl } from "../report-links";
import type { PublicReviewItem } from "../types";
import { ShareProfileButton } from "./ShareProfileButton";

const AVG_RATING_FMT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  numberingSystem: "latn",
});

export interface ReviewsReadOnlyListProps {
  reviews: PublicReviewItem[];
  avgRating: number;
  reviewsCount: number;
  technicianId: string;
  technicianName: string;
  clientAppUrl: string;
  isPubliclyVisible?: boolean;
  adminWhatsapp?: string;
}

export function ReviewsReadOnlyList({
  reviews,
  avgRating,
  reviewsCount,
  technicianId,
  technicianName,
  clientAppUrl,
  isPubliclyVisible = false,
  adminWhatsapp = ADMIN_WHATSAPP_NUMBER,
}: ReviewsReadOnlyListProps) {
  const formattedAvg = AVG_RATING_FMT.format(avgRating);

  const filledStars = Math.round(avgRating);

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-5 lg:space-y-0">
      <Card className="lg:col-span-4 p-4 md:p-5 space-y-4 text-start">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">ملخص التقييمات</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            متوسط تقييمات العملاء الظاهرة على صفحتك العامة.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-elevated p-4 text-center space-y-2">
          <p
            dir="ltr"
            className="text-3xl font-bold text-foreground tabular-nums"
          >
            {formattedAvg}
          </p>

          <div
            className="flex items-center justify-center gap-1"
            aria-label={`التقييم ${formattedAvg} من 5`}
          >
            {[1, 2, 3, 4, 5].map((starIndex) => (
              <Star
                key={starIndex}
                className={`size-4 shrink-0 ${
                  starIndex <= filledStars
                    ? "text-warning-text fill-warning"
                    : "text-border-strong"
                }`}
                strokeWidth={2}
                aria-hidden="true"
              />
            ))}
          </div>

          <p className="text-xs font-semibold text-muted-foreground">
            بناءً على{" "}
            <span dir="ltr" className="tabular-nums font-bold text-foreground">
              {formatMetricNumber(reviewsCount)}
            </span>{" "}
            تقييم منشور
          </p>
        </div>

        <div className="rounded-xl border border-accent/25 bg-accent/10 p-3.5 space-y-3">
          <p className="text-xs font-semibold text-foreground leading-relaxed">
            التقييمات الجيدة تزيد ترتيبك وثقة العملاء الجدد. شارك رابط صفحتك مع عملائك بعد إنهاء العمل.
          </p>
          {isPubliclyVisible ? (
            <ShareProfileButton
              technicianId={technicianId}
              technicianName={technicianName}
              isPubliclyVisible={isPubliclyVisible}
              clientAppUrl={clientAppUrl}
            />
          ) : (
            <Link
              href="/dashboard"
              scroll={false}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border-strong bg-card px-3 py-2 text-xs font-bold text-foreground hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              مراجعة شروط الظهور للمشاركة
            </Link>
          )}
        </div>
      </Card>

      <Card className="lg:col-span-8 p-4 md:p-5 space-y-4">
        <div className="space-y-1 text-start">
          <h2 className="text-lg font-bold text-foreground">
            تقييمات العملاء المنشورة
          </h2>
          <p className="text-xs text-muted-foreground">
            يمكنك مراجعة تعليقات العملاء أو الإبلاغ عن أي تقييم مخالف للإدارة.
          </p>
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
                adminPhone: adminWhatsapp,
                technicianName,
                technicianId,
                reviewId: review.id,
                rating: review.rating,
                clientAppUrl,
              });

              return (
                <li
                  key={review.id}
                  className="rounded-xl border border-border bg-elevated p-4 space-y-2.5"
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
                        className="size-3.5 text-warning-text fill-warning shrink-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span
                        dir="ltr"
                        className="text-xs font-bold text-foreground tabular-nums"
                      >
                        {review.rating} / 5
                      </span>
                    </div>
                  </div>

                  {review.comment && (
                    <p className="text-sm text-foreground leading-relaxed text-start">
                      {review.comment}
                    </p>
                  )}

                  {reportUrl && (
                    <div className="flex justify-end pt-1">
                      <a
                        href={reportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-danger-text hover:border-danger/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                      >
                        <Flag
                          className="size-3.5 shrink-0"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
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
    </div>
  );
}
