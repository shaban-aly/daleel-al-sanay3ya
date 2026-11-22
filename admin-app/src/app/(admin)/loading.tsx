import * as React from "react";

/**
 * هيكل تحميل عظمي (Skeleton Loading) للشاشة الرئيسية بلوحة الإدارة
 * متطابق هندسياً مع شبكة كروت المؤشرات (عمودان للموبايل و 4 للديسكتوب) لتفادي Layout Shift
 */
export default function AdminOverviewLoading() {
  return (
    <div
      className="space-y-8"
      aria-busy="true"
      aria-label="جاري تحميل مؤشرات لوحة الإدارة…"
    >
      {/* الترويسة الرئيسية */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div className="space-y-2">
          <div className="h-7 w-48 sm:w-60 bg-elevated animate-pulse motion-reduce:animate-none rounded-lg" />
          <div className="h-4 w-72 sm:w-96 max-w-full bg-elevated/70 animate-pulse motion-reduce:animate-none rounded-md" />
        </div>
      </div>

      {/* قسم المؤشرات الأربعة والنسبة المئوية */}
      <div className="space-y-4 sm:space-y-6">
        {/* شبكة البطاقات الأربع (عمودان على الموبايل و 4 على الديسكتوب متطابقة مع OverviewCards) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-3.5 sm:p-5 flex flex-col justify-between h-36 sm:h-44 animate-pulse motion-reduce:animate-none"
            >
              {/* ترويسة الكارت: مساحة الأيقونة والشارة */}
              <div className="flex items-start justify-between gap-2 mb-3 sm:mb-4">
                <div className="size-9 sm:size-11 rounded-lg sm:rounded-xl bg-elevated shrink-0" />
                <div className="h-5 w-12 sm:w-16 rounded-full bg-elevated shrink-0" />
              </div>

              {/* الأرقام والخطوط الإحصائية */}
              <div className="space-y-2">
                <div className="h-3.5 w-24 bg-elevated rounded" />
                <div className="h-7 sm:h-8 w-16 bg-elevated rounded" />
                <div className="hidden sm:block h-3 w-3/4 bg-elevated/60 rounded" />
              </div>

              {/* رابط أسفل الكارت */}
              <div className="pt-2.5 sm:pt-4 mt-2.5 sm:mt-4 border-t border-border flex items-center justify-between">
                <div className="h-3 w-16 bg-elevated rounded" />
                <div className="size-3.5 sm:size-4 bg-elevated rounded" />
              </div>
            </div>
          ))}
        </div>

        {/* شريط التقدم اللوني */}
        <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-3.5 sm:p-5 space-y-3 sm:space-y-4 animate-pulse motion-reduce:animate-none">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="h-4 w-48 bg-elevated rounded" />
            <div className="h-3 w-32 bg-elevated rounded" />
          </div>
          <div className="h-2.5 sm:h-3 w-full bg-elevated rounded-full" />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="h-3 w-40 bg-elevated rounded" />
            <div className="h-3 w-40 bg-elevated rounded" />
          </div>
        </div>
      </div>

      {/* قسم الإجراءات السريعة (Quick Actions) */}
      <div className="space-y-3 sm:space-y-4">
        <div className="h-5 w-44 bg-elevated animate-pulse motion-reduce:animate-none rounded" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="bg-card border border-border rounded-[var(--radius-card)] p-3.5 sm:p-4 flex flex-col justify-between h-32 sm:h-36 animate-pulse motion-reduce:animate-none"
            >
              <div className="space-y-2.5">
                <div className="size-9 sm:size-10 rounded-lg sm:rounded-xl bg-elevated" />
                <div className="h-3.5 w-32 bg-elevated rounded" />
                <div className="h-3 w-44 max-w-full bg-elevated/60 rounded" />
              </div>
              <div className="pt-3 mt-3 border-t border-border flex items-center justify-between">
                <div className="h-3 w-20 bg-elevated rounded" />
                <div className="size-3.5 bg-elevated rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
