"use client";

import Link from "next/link";
import { Briefcase, RotateCcw, Wrench } from "lucide-react";

export interface CategoryEmptyStateProps {
  categoryName: string;
  categorySlug: string;
  activeArea?: string | null;
  isFiltered: boolean;
}

export function CategoryEmptyState({
  categoryName,
  categorySlug,
  activeArea,
  isFiltered,
}: CategoryEmptyStateProps) {
  const requestHref = `/request-technician?category=${encodeURIComponent(
    categorySlug
  )}${activeArea ? `&area=${encodeURIComponent(activeArea)}` : ""}`;

  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-border-strong bg-card p-8 sm:p-12 text-center space-y-3 shadow-2xs">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-elevated text-muted-foreground">
        <Briefcase className="size-6" strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="text-base sm:text-lg font-bold text-foreground">
        {isFiltered
          ? `لا يوجد صنايعية يطابقون خيارات البحث المحددة في تخصص ${categoryName}`
          : `لا يوجد صنايعية مسجلين حالياً في تخصص ${categoryName}`}
      </h2>
      <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
        {isFiltered
          ? "يمكنك تغيير اسم البحث أو اختيار «كل المناطق» لعرض جميع الفنيين المتاحين، أو طلب فني عبر المنصة."
          : "جاري إضافة فنيين جدد واعتمادهم بالسويس قريباً، ويمكنك طلب فني وسنساعدك في الوصول لفني متاح."}
      </p>
      <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href={requestHref}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-action px-4 py-2 text-xs sm:text-sm font-bold text-on-action hover:opacity-90 transition-opacity"
        >
          <Wrench className="size-4" strokeWidth={2} aria-hidden="true" />
          <span>اطلب فني عبر المنصة</span>
        </Link>
        {isFiltered ? (
          <Link
            href={`/categories/${categorySlug}`}
            scroll={false}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs sm:text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
            <span>إعادة ضبط الفلاتر</span>
          </Link>
        ) : (
          <Link
            href="/categories"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-elevated px-4 py-2 text-xs sm:text-sm font-semibold text-foreground hover:bg-popover transition-colors"
          >
            <span>تصفح باقي التخصصات والمهن</span>
          </Link>
        )}
      </div>
    </div>
  );
}
