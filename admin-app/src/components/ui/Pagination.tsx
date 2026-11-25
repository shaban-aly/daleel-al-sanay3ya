"use client";

import * as React from "react";
import {
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DOTS, getPaginationRange } from "./pagination-utils";
import { PageButton } from "./PaginationButton";

export interface PaginationProps extends React.ComponentPropsWithoutRef<"nav"> {
  /** رقم الصفحة الحالية (يبدأ من 1) */
  currentPage: number;
  /** إجمالي عدد الصفحات */
  totalPages: number;
  /** دالة تغيير الصفحة عند الاعتماد على أزرار Client-side */
  onPageChange?: (page: number) => void;
  /** دالة توليد الرابط عند استخدام روابط Next.js (URL Search Params) أو قالب نصي مثل /search?page={page} */
  getPageHref?: ((page: number) => string) | string;
  /** عدد الأرقام المجاورة للصفحة الحالية (الافتراضي: 1) */
  siblingCount?: number;
  /** إظهار أزرار الانتقال المباشر لأول وآخر صفحة (الافتراضي: false) */
  showFirstLast?: boolean;
  /** إظهار نص "السابق" و "التالي" بجوار الأيقونات على الشاشات المتوسطة والكبيرة (الافتراضي: true) */
  showPrevNextText?: boolean;
  /** إخفاء الباجنيشن بالكامل إذا كان إجمالي الصفحات صفحة واحدة أو أقل (الافتراضي: true) */
  hideOnSinglePage?: boolean;
  /** إجمالي عدد العناصر في كل الصفحات لعرض ملخص النتائج (اختياري) */
  totalItems?: number;
  /** عدد العناصر في الصفحة الواحدة لحساب نطاق العناصر المعروضة (اختياري) */
  pageSize?: number;
  /** محتوى مخصص لعرض ملخص النتائج بدلاً من الحساب التلقائي (اختياري) */
  customSummary?: React.ReactNode;
  /** تعطيل جميع أزرار وروابط التنقل */
  disabled?: boolean;
  /** التحكم في التمرير لأعلى عند الانتقال عبر روابط Next.js (الافتراضي: false) */
  scroll?: boolean;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  getPageHref,
  siblingCount = 1,
  showFirstLast = false,
  showPrevNextText = true,
  hideOnSinglePage = true,
  totalItems,
  pageSize,
  customSummary,
  disabled = false,
  scroll = false,
  className,
  ...props
}: PaginationProps) {
  const safeCurrentPage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const paginationRange = React.useMemo(
    () =>
      getPaginationRange({
        totalPages,
        currentPage: safeCurrentPage,
        siblingCount,
      }),
    [totalPages, safeCurrentPage, siblingCount]
  );

  if (hideOnSinglePage && totalPages <= 1) {
    return null;
  }

  const hasPrev = safeCurrentPage > 1 && !disabled;
  const hasNext = safeCurrentPage < totalPages && !disabled;

  let summaryContent: React.ReactNode = customSummary;
  if (!summaryContent && totalItems !== undefined) {
    const startItem = pageSize
      ? Math.min((safeCurrentPage - 1) * pageSize + 1, totalItems)
      : 1;
    const endItem = pageSize
      ? Math.min(safeCurrentPage * pageSize, totalItems)
      : totalItems;

    summaryContent = (
      <span>
        عرض{" "}
        <span dir="ltr" className="tabular-nums font-semibold text-foreground">
          {startItem}
        </span>
        {" - "}
        <span dir="ltr" className="tabular-nums font-semibold text-foreground">
          {endItem}
        </span>{" "}
        من{" "}
        <span dir="ltr" className="tabular-nums font-semibold text-foreground">
          {totalItems}
        </span>{" "}
        نتيجة
      </span>
    );
  }

  return (
    <nav
      role="navigation"
      aria-label="التنقل بين الصفحات"
      dir="rtl"
      className={cn(
        "flex flex-col sm:flex-row items-center justify-between gap-3 w-full py-4 select-none",
        !summaryContent && "sm:justify-center",
        className
      )}
      {...props}
    >
      {summaryContent && (
        <div className="text-xs sm:text-sm text-muted-foreground font-medium text-center sm:text-start order-2 sm:order-1">
          {summaryContent}
        </div>
      )}

      <ul className="flex items-center gap-1 sm:gap-1.5 flex-wrap justify-center order-1 sm:order-2">
        {showFirstLast && (
          <li>
            <PageButton
              page={1}
              disabled={!hasPrev}
              ariaLabel="الانتقال إلى الصفحة الأولى"
              getPageHref={getPageHref}
              onPageChange={onPageChange}
              scroll={scroll}
              className="gap-1 px-2 sm:px-2.5"
            >
              <ChevronsRight className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">الصفحة الأولى</span>
            </PageButton>
          </li>
        )}

        <li>
          <PageButton
            page={safeCurrentPage - 1}
            disabled={!hasPrev}
            ariaLabel="الصفحة السابقة"
            getPageHref={getPageHref}
            onPageChange={onPageChange}
            scroll={scroll}
            className="gap-1 sm:gap-1.5 px-2.5 sm:px-3"
          >
            <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            {showPrevNextText && (
              <span className="hidden sm:inline text-xs sm:text-sm">السابق</span>
            )}
            <span className="sr-only sm:not-sr-only sm:hidden">السابق</span>
          </PageButton>
        </li>

        {paginationRange.map((item, idx) => {
          if (item === DOTS) {
            return (
              <li
                key={`dots-${idx}`}
                aria-hidden="true"
                className="inline-flex items-center justify-center min-w-7 min-h-9 sm:min-w-8 sm:min-h-11 text-muted-foreground select-none"
              >
                <MoreHorizontal className="size-4 shrink-0" />
              </li>
            );
          }

          const pageNumber = item as number;
          const isCurrent = pageNumber === safeCurrentPage;

          return (
            <li key={pageNumber}>
              <PageButton
                page={pageNumber}
                isCurrent={isCurrent}
                disabled={disabled}
                ariaLabel={`الصفحة ${pageNumber}`}
                getPageHref={getPageHref}
                onPageChange={onPageChange}
                scroll={scroll}
              >
                <span dir="ltr" className="tabular-nums">
                  {pageNumber}
                </span>
              </PageButton>
            </li>
          );
        })}

        <li>
          <PageButton
            page={safeCurrentPage + 1}
            disabled={!hasNext}
            ariaLabel="الصفحة التالية"
            getPageHref={getPageHref}
            onPageChange={onPageChange}
            scroll={scroll}
            className="gap-1 sm:gap-1.5 px-2.5 sm:px-3"
          >
            {showPrevNextText && (
              <span className="hidden sm:inline text-xs sm:text-sm">التالي</span>
            )}
            <span className="sr-only sm:not-sr-only sm:hidden">التالي</span>
            <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
          </PageButton>
        </li>

        {showFirstLast && (
          <li>
            <PageButton
              page={totalPages}
              disabled={!hasNext}
              ariaLabel="الانتقال إلى الصفحة الأخيرة"
              getPageHref={getPageHref}
              onPageChange={onPageChange}
              scroll={scroll}
              className="gap-1 px-2 sm:px-2.5"
            >
              <ChevronsLeft className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">الصفحة الأخيرة</span>
            </PageButton>
          </li>
        )}
      </ul>
    </nav>
  );
}
