import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchServiceRequests } from "@/features/service-requests/queries";
import { ServiceRequestsManager } from "@/features/service-requests/components";
import type { ServiceRequestTabType } from "@/features/service-requests/types";

export const metadata = {
  title: "طلبات الفنيين — لوحة الإدارة",
  description:
    "إدارة ومتابعة طلبات توفير الصنايعية الواردة من العملاء والتواصل معهم",
};

interface ServiceRequestsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const VALID_TABS: ReadonlyArray<ServiceRequestTabType> = [
  "all",
  "new",
  "in_progress",
  "completed",
  "cancelled",
];

function pickSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * صفحة إدارة طلبات الفنيين (Thin Page - Server Component)
 */
export default async function ServiceRequestsPage(
  props: ServiceRequestsPageProps
) {
  await connection();
  const params = await props.searchParams;

  const requests = await fetchServiceRequests();

  const rawTab = pickSingleParam(params.tab) as ServiceRequestTabType | undefined;
  const initialTab: ServiceRequestTabType =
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
            طلبات الفنيين
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            متابعة طلبات توفير الصنايعية الواردة من العملاء والتواصل المباشر معهم وتحديث حالة الطلب
          </p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="p-8 text-center text-sm text-muted-foreground">
            جاري تحميل طلبات الفنيين...
          </div>
        }
      >
        <ServiceRequestsManager
          initialRequests={requests}
          initialTab={initialTab}
          initialQuery={initialQuery}
          initialModal={initialModal}
          initialModalId={initialModalId}
          initialPage={initialPage}
        />
      </Suspense>
    </div>
  );
}
