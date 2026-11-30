import * as React from "react";

/**
 * هيكل تحميل عظمي (Skeleton Loading) للشاشة الرئيسية بلوحة الإدارة
 * متطابق مع بنية OverviewCards و OverviewEngagementCard و Feeds و 8 QuickLinks
 */
export default function AdminOverviewLoading() {
  return (
    <div
      className="space-y-6 sm:space-y-8"
      aria-busy="true"
      aria-label="جاري تحميل مؤشرات لوحة الإدارة…"
    >
      {/* 1) الترويسة الرئيسية */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div className="space-y-2">
          <div className="h-7 w-48 sm:w-60 bg-elevated animate-pulse motion-reduce:animate-none rounded-lg" />
          <div className="h-4 w-72 sm:w-96 max-w-full bg-elevated/70 animate-pulse motion-reduce:animate-none rounded-md" />
        </div>
      </div>

      {/* 2) 4 بطاقات KPIs + صف التفاعل/المنتهية + 3 بطاقات ثانوية + شريط النسبة */}
      <div className="space-y-4 sm:space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-3.5 sm:p-5 flex flex-col justify-between h-36 sm:h-44 animate-pulse motion-reduce:animate-none"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="size-9 sm:size-11 rounded-xl bg-elevated shrink-0" />
                <div className="h-5 w-14 rounded-full bg-elevated shrink-0" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-24 bg-elevated rounded" />
                <div className="h-7 sm:h-8 w-16 bg-elevated rounded" />
              </div>
              <div className="pt-2.5 mt-2.5 border-t border-border flex items-center justify-between">
                <div className="h-3 w-16 bg-elevated rounded" />
                <div className="size-4 bg-elevated rounded" />
              </div>
            </div>
          ))}
        </div>

        {/* صف التفاعل لآخر 30 يوماً + الاشتراكات القريبة من الانتهاء */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-5">
          <div className="lg:col-span-2 bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 sm:p-5 space-y-4 animate-pulse motion-reduce:animate-none">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1.5">
                <div className="h-4 w-44 bg-elevated rounded" />
                <div className="h-3 w-64 max-w-full bg-elevated/70 rounded" />
              </div>
              <div className="h-5 w-16 rounded-full bg-elevated shrink-0" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="h-20 rounded-xl bg-elevated border border-border" />
              <div className="h-20 rounded-xl bg-elevated border border-border" />
            </div>
          </div>
          <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 sm:p-5 flex flex-col justify-between h-44 animate-pulse motion-reduce:animate-none">
            <div className="flex items-start justify-between gap-2">
              <div className="size-10 rounded-xl bg-elevated" />
              <div className="h-5 w-20 rounded-full bg-elevated" />
            </div>
            <div className="space-y-2">
              <div className="h-3.5 w-32 bg-elevated rounded" />
              <div className="h-7 w-14 bg-elevated rounded" />
            </div>
            <div className="h-3 w-28 bg-elevated rounded" />
          </div>
        </div>

        {/* 3 بطاقات إحصائيات ثانوية (طلبات، عملاء، تقييمات) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 flex items-center justify-between gap-3 animate-pulse motion-reduce:animate-none"
            >
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-elevated shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-28 bg-elevated rounded" />
                  <div className="h-6 w-12 bg-elevated rounded" />
                </div>
              </div>
              <div className="h-3.5 w-16 bg-elevated rounded shrink-0" />
            </div>
          ))}
        </div>

        {/* شريط التوزيع البصري للاشتراكات */}
        <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-3.5 sm:p-5 space-y-3 animate-pulse motion-reduce:animate-none">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="h-4 w-48 bg-elevated rounded" />
            <div className="h-3 w-36 bg-elevated rounded" />
          </div>
          <div className="h-3 w-full bg-elevated rounded-full" />
        </div>
      </div>

      {/* 3) 3 بطاقات خلاصة النشاط الأخير والأعلى تفاعلاً */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 sm:p-5 space-y-3 animate-pulse motion-reduce:animate-none"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-5 w-36 bg-elevated rounded" />
              <div className="h-4 w-16 bg-elevated rounded" />
            </div>
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((__, itemIndex) => (
                <div key={itemIndex} className="h-14 rounded-xl bg-elevated border border-border" />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* 4) 8 اختصارات سريعة للأقسام */}
      <div className="space-y-3">
        <div className="h-5 w-40 bg-elevated animate-pulse motion-reduce:animate-none rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-11 rounded-xl border border-border bg-card px-3.5 flex items-center justify-between animate-pulse motion-reduce:animate-none"
            >
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-elevated shrink-0" />
                <div className="h-3.5 w-24 bg-elevated rounded" />
              </div>
              <div className="size-4 bg-elevated rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
