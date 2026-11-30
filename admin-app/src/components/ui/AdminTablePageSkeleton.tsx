import * as React from "react";

/**
 * هيكل تحميل عظمي موحد لصفحات الجداول والقوائم الإدارية
 * يطابق الترويسة وشريط التبويبات/البحث والجدول/الكروت لتفادي Layout Shift
 */
export function AdminTablePageSkeleton() {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-label="جاري تحميل البيانات…"
    >
      {/* الترويسة */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div className="space-y-2">
          <div className="h-7 w-48 sm:w-64 bg-elevated animate-pulse motion-reduce:animate-none rounded-lg" />
          <div className="h-4 w-72 sm:w-96 max-w-full bg-elevated/70 animate-pulse motion-reduce:animate-none rounded-md" />
        </div>
        <div className="h-11 w-36 bg-elevated animate-pulse motion-reduce:animate-none rounded-xl shrink-0" />
      </div>

      {/* شريط التبويبات والبحث */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-hidden">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-10 w-24 bg-elevated animate-pulse motion-reduce:animate-none rounded-xl shrink-0"
            />
          ))}
        </div>
        <div className="h-11 w-full lg:w-72 bg-elevated animate-pulse motion-reduce:animate-none rounded-xl" />
      </div>

      {/* جدول الديسكتوب */}
      <div className="hidden md:block bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] overflow-hidden">
        <div className="border-b border-border bg-elevated px-4 py-3.5 grid grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-4 bg-card/80 animate-pulse motion-reduce:animate-none rounded"
            />
          ))}
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: 6 }).map((_, rowIndex) => (
            <div key={rowIndex} className="px-4 py-4 grid grid-cols-5 gap-4 items-center">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-full bg-elevated animate-pulse motion-reduce:animate-none shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 w-28 bg-elevated animate-pulse motion-reduce:animate-none rounded" />
                  <div className="h-3 w-20 bg-elevated/70 animate-pulse motion-reduce:animate-none rounded" />
                </div>
              </div>
              <div className="h-4 w-24 bg-elevated animate-pulse motion-reduce:animate-none rounded" />
              <div className="h-4 w-24 bg-elevated animate-pulse motion-reduce:animate-none rounded" />
              <div className="h-6 w-20 bg-elevated animate-pulse motion-reduce:animate-none rounded-full" />
              <div className="h-9 w-24 ms-auto bg-elevated animate-pulse motion-reduce:animate-none rounded-lg" />
            </div>
          ))}
        </div>
      </div>

      {/* كروت الموبايل */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 space-y-3 animate-pulse motion-reduce:animate-none"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-elevated shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-4 w-28 bg-elevated rounded" />
                  <div className="h-3 w-20 bg-elevated/70 rounded" />
                </div>
              </div>
              <div className="h-6 w-16 rounded-full bg-elevated shrink-0" />
            </div>
            <div className="h-9 w-full bg-elevated rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
