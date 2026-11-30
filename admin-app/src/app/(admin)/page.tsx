import * as React from "react";
import { connection } from "next/server";
import Link from "next/link";
import { MessageSquare, ClipboardList, ArrowUpRight } from "lucide-react";
import {
  fetchOverviewMetrics,
  fetchOverviewFeeds,
} from "@/features/overview/queries";
import {
  OverviewCards,
  OverviewRecentTechniciansCard,
  OverviewRecentReviewsCard,
  OverviewTopEngagementCard,
  OverviewQuickLinks,
} from "@/features/overview/components";

export const metadata = {
  title: "الرئيسية — لوحة الإدارة",
  description: "نظرة عامة على نشاط المنصة وطلبات التوثيق والاشتراكات",
};

/**
 * الصفحة الرئيسية للوحة الإدارة (Thin Page - Server Component)
 * جلب مقاييس المنصة والتغذية الحية وعرضها مع اختصارات الأقسام
 */
export default async function AdminOverviewPage() {
  await connection();

  const [metrics, feeds] = await Promise.all([
    fetchOverviewMetrics(),
    fetchOverviewFeeds(),
  ]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 1) الترويسة الرئيسية */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            لوحة الإدارة والتحكم
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            مرحباً بك في لوحة تحكم دليل الصنايعية — متابعة التوثيق، الاشتراكات، والنشاط العام
          </p>
        </div>
      </div>

      {/* 2) تنبيه وجود رسائل تواصل أو طلبات فنيين جديدة */}
      {(metrics.newMessages > 0 || metrics.newServiceRequests > 0) && (
        <div
          className={`grid grid-cols-1 gap-3 ${
            metrics.newMessages > 0 && metrics.newServiceRequests > 0
              ? "lg:grid-cols-2"
              : ""
          }`}
        >
          {metrics.newMessages > 0 && (
            <Link
              href="/messages?tab=new"
              className="bg-warning/15 border border-warning/40 rounded-[var(--radius-card)] p-4 flex items-center justify-between gap-3 hover:bg-warning/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-warning text-on-warning flex items-center justify-center shrink-0">
                  <MessageSquare className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">
                    لديك{" "}
                    <span dir="ltr" className="tabular-nums">
                      {metrics.newMessages}
                    </span>{" "}
                    رسالة تواصل جديدة بانتظار المراجعة
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    اضغط للانتقال إلى صندوق رسائل التواصل والرد عليها
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-accent shrink-0">
                <span>فتح الصندوق</span>
                <ArrowUpRight
                  className="size-4 rtl:-scale-x-100"
                  aria-hidden="true"
                />
              </span>
            </Link>
          )}

          {metrics.newServiceRequests > 0 && (
            <Link
              href="/service-requests?tab=new"
              className="bg-warning/15 border border-warning/40 rounded-[var(--radius-card)] p-4 flex items-center justify-between gap-3 hover:bg-warning/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-warning text-on-warning flex items-center justify-center shrink-0">
                  <ClipboardList className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">
                    لديك{" "}
                    <span dir="ltr" className="tabular-nums">
                      {metrics.newServiceRequests}
                    </span>{" "}
                    طلب فني جديد بانتظار المتابعة
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    اضغط للانتقال إلى طلبات الفنيين والتواصل مع العملاء
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-accent shrink-0">
                <span>عرض الطلبات</span>
                <ArrowUpRight
                  className="size-4 rtl:-scale-x-100"
                  aria-hidden="true"
                />
              </span>
            </Link>
          )}
        </div>
      )}

      {/* 3) بطاقات المؤشرات والـ KPIs والتفاعل */}
      <OverviewCards metrics={metrics} />

      {/* 4) خلاصة النشاط الأخير والأعلى تفاعلاً */}
      <section
        aria-label="النشاط الأخير والأعلى تفاعلاً"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5"
      >
        <OverviewRecentTechniciansCard technicians={feeds.recentTechnicians} />
        <OverviewRecentReviewsCard reviews={feeds.recentReviews} />
        <OverviewTopEngagementCard
          technicians={feeds.topEngagedTechnicians}
        />
      </section>

      {/* 5) اختصارات سريعة للأقسام */}
      <OverviewQuickLinks metrics={metrics} />
    </div>
  );
}
