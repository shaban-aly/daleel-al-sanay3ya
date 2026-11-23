import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchSubscriptionRequests } from "@/features/subscriptions/queries";
import { SubscriptionsManager } from "@/features/subscriptions/components";

export const metadata = {
  title: "الاشتراكات والإيصالات — لوحة الإدارة",
  description: "مراجعة واعتماد إيصالات سداد الاشتراكات وتمديد فترات الصنايعية",
};

interface SubscriptionsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/**
 * صفحة إدارة الاشتراكات والإيصالات (Thin Page - Server Component)
 * قراءة البيانات حصرياً عبر queries.ts والتفاعل عبر SubscriptionsManager
 */
export default async function SubscriptionsPage(props: SubscriptionsPageProps) {
  await connection();
  await props.searchParams;

  const requests = await fetchSubscriptionRequests();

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
        <SubscriptionsManager initialRequests={requests} />
      </Suspense>
    </div>
  );
}
