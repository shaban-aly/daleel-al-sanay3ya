"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";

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

const DOTS = "dots";
type PaginationItem = number | typeof DOTS;

function usePaginationRange({
  totalPages,
  currentPage,
  siblingCount = 1,
}: {
  totalPages: number;
  currentPage: number;
  siblingCount?: number;
}): PaginationItem[] {
  return React.useMemo(() => {
    // إجمالي الخانات: siblingCount على الجانبين + أول صفحة + آخر صفحة + الحالية + 2 فواصل
    const totalPageNumbers = siblingCount * 2 + 5;

    // إذا كان إجمالي الصفحات صغيراً، نعرض كل الأرقام بدون فواصل
    if (totalPages <= totalPageNumbers) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
    const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages);

    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < totalPages - 1;

    // الحالة 1: الفواصل على اليسار فقط (الأرقام الأكبر)
    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingCount;
      const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1);
      return [...leftRange, DOTS, totalPages];
    }

    // الحالة 2: الفواصل على اليمين فقط (الأرقام الأصغر)
    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingCount;
      const rightRange = Array.from(
        { length: rightItemCount },
        (_, i) => totalPages - rightItemCount + i + 1
      );
      return [1, DOTS, ...rightRange];
    }

    // الحالة 3: فواصل على الجانبين
    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = Array.from(
        { length: rightSiblingIndex - leftSiblingIndex + 1 },
        (_, i) => leftSiblingIndex + i
      );
      return [1, DOTS, ...middleRange, DOTS, totalPages];
    }

    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }, [totalPages, currentPage, siblingCount]);
}

interface PageButtonProps {
  page: number;
  isCurrent?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
  getPageHref?: ((page: number) => string) | string;
  onPageChange?: (page: number) => void;
  scroll?: boolean;
}

function resolvePageHref(
  getPageHref: ((page: number) => string) | string | undefined,
  page: number
): string | undefined {
  if (!getPageHref) return undefined;
  if (typeof getPageHref === "function") {
    return getPageHref(page);
  }
  if (getPageHref.includes("[page]")) {
    return getPageHref.replace("[page]", String(page));
  }
  if (getPageHref.includes("{page}")) {
    return getPageHref.replace("{page}", String(page));
  }
  return `${getPageHref}${getPageHref.includes("?") ? "&" : "?"}page=${page}`;
}

function PageButton({
  page,
  isCurrent = false,
  disabled = false,
  ariaLabel,
  className,
  children,
  getPageHref,
  onPageChange,
  scroll = false,
}: PageButtonProps) {
  const baseClasses = cn(
    "inline-flex items-center justify-center rounded-xl font-semibold select-none",
    "min-w-9 min-h-9 sm:min-w-11 sm:min-h-11 px-2.5 sm:px-3 text-xs sm:text-sm",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
    className
  );

  if (isCurrent) {
    return (
      <span
        aria-current="page"
        aria-label={ariaLabel || `الصفحة ${page}`}
        className={cn(
          baseClasses,
          "bg-accent text-on-accent font-bold shadow-xs border border-accent cursor-default"
        )}
      >
        {children}
      </span>
    );
  }

  if (disabled) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        aria-label={ariaLabel}
        className={cn(
          baseClasses,
          "opacity-40 cursor-not-allowed pointer-events-none border border-border/60 text-muted-foreground bg-card/60"
        )}
      >
        {children}
      </button>
    );
  }

  const href = resolvePageHref(getPageHref, page);
  if (href) {
    return (
      <Link
        href={href}
        scroll={scroll}
        aria-label={ariaLabel || `الانتقال إلى الصفحة ${page}`}
        onClick={() => onPageChange?.(page)}
        className={cn(
          baseClasses,
          "bg-card text-foreground border border-border hover:bg-elevated hover:border-border-strong hover:text-accent active:scale-95 motion-reduce:transform-none cursor-pointer"
        )}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel || `الانتقال إلى الصفحة ${page}`}
      onClick={() => onPageChange?.(page)}
      className={cn(
        baseClasses,
        "bg-card text-foreground border border-border hover:bg-elevated hover:border-border-strong hover:text-accent active:scale-95 motion-reduce:transform-none cursor-pointer"
      )}
    >
      {children}
    </button>
  );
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
  const paginationRange = usePaginationRange({
    totalPages,
    currentPage: safeCurrentPage,
    siblingCount,
  });

  if (hideOnSinglePage && totalPages <= 1) {
    return null;
  }

  const hasPrev = safeCurrentPage > 1 && !disabled;
  const hasNext = safeCurrentPage < totalPages && !disabled;

  // ملخص النتائج
  let summaryContent: React.ReactNode = customSummary;
  if (!summaryContent && totalItems !== undefined) {
    const startItem = pageSize ? Math.min((safeCurrentPage - 1) * pageSize + 1, totalItems) : 1;
    const endItem = pageSize ? Math.min(safeCurrentPage * pageSize, totalItems) : totalItems;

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
        {/* زر الانتقال لأول صفحة (اختياري) */}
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

        {/* زر الصفحة السابقة (في RTL السهم يشير لليمين) */}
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

        {/* أرقام الصفحات والفواصل */}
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

        {/* زر الصفحة التالية (في RTL السهم يشير لليسار) */}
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

        {/* زر الانتقال لآخر صفحة (اختياري) */}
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
