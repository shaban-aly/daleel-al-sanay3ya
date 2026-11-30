import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchAdminReviews } from "@/features/reviews/queries";
import { ReviewsManager } from "@/features/reviews/components";

export const metadata = {
  title: "إدارة التقييمات — لوحة الإدارة",
  description: "مراجعة تقييمات العملاء للصنايعية وإظهارها أو إخفاؤها أو حذفها",
};

interface ReviewsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function pickSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * صفحة إدارة التقييمات (Thin Page - Server Component)
 */
export default async function ReviewsPage(props: ReviewsPageProps) {
  await connection();
  const params = await props.searchParams;

  const status = pickSingleParam(params.status);
  const rating = pickSingleParam(params.rating);
  const q = pickSingleParam(params.q);
  const page = Number(pickSingleParam(params.page)) || 1;
  const modal = pickSingleParam(params.modal);
  const id = pickSingleParam(params.id);

  const data = await fetchAdminReviews({
    status,
    rating,
    q,
    page,
    pinnedId: modal === "view" ? id : undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            إدارة التقييمات
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            مراجعة تقييمات العملاء على الصنايعية وإدارة ظهورها وملاحظات الإشراف
          </p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="p-8 text-center text-sm text-muted-foreground">
            جاري تحميل التقييمات...
          </div>
        }
      >
        <ReviewsManager
          initialData={data}
          initialStatus={status}
          initialRating={rating}
          initialQuery={q}
          initialPage={page}
          initialModal={modal}
          initialModalId={id}
        />
      </Suspense>
    </div>
  );
}
