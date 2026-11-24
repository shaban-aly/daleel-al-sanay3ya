import * as React from "react";

export const DOTS = "dots" as const;
export type PaginationItem = number | typeof DOTS;

export function usePaginationRange({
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

export function resolvePageHref(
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
