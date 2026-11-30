import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchSubscriptionRequests } from "@/features/subscriptions/queries";
import { SubscriptionsManager } from "@/features/subscriptions/components";
import type { SubscriptionTabType } from "@/features/subscriptions/types";

export const metadata = {
  title: "الاشتراكات والإيصالات — لوحة الإدارة",
  description: "مراجعة واعتماد إيصالات سداد الاشتراكات وتمديد فترات الصنايعية",
};

interface SubscriptionsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const VALID_TABS: ReadonlyArray<SubscriptionTabType> = [
  "all",
  "pending",
  "approved",
  "rejected",
];

function pickSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * صفحة إدارة الاشتراكات والإيصالات (Thin Page - Server Component)
 * قراءة البيانات حصرياً عبر queries.ts والتفاعل عبر SubscriptionsManager
 */
export default async function SubscriptionsPage(props: SubscriptionsPageProps) {
  await connection();
  const params = await props.searchParams;

  const requests = await fetchSubscriptionRequests();

  const rawTab = pickSingleParam(params.tab) as SubscriptionTabType | undefined;
  const initialTab: SubscriptionTabType =
    rawTab && VALID_TABS.includes(rawTab) ? rawTab : "all";
  const initialQuery = pickSingleParam(params.q) ?? "";
  const initialModal = pickSingleParam(params.modal) ?? null;
  const initialModalId = pickSingleParam(params.id) ?? null;
  const parsedPage = Number(pickSingleParam(params.page));
  const initialPage =
    Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            الاشتراكات وإيصالات السداد
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            فحص ومراجعة إيصالات التحويل البنكي والمحافظ الإلكترونية، وتمديد اشتراكات الصنايعية
          </p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="p-8 text-center text-sm text-muted-foreground">
            جاري تحميل البيانات...
          </div>
        }
      >
        <SubscriptionsManager
          initialRequests={requests}
          initialTab={initialTab}
          initialQuery={initialQuery}
          initialPage={initialPage}
          initialModal={initialModal}
          initialModalId={initialModalId}
        />
      </Suspense>
    </div>
  );
}
