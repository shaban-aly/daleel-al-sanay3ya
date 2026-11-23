"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

export interface DirectoryFilterParams {
  category?: string;
  area?: string;
  q?: string;
  page?: number;
}

/**
 * Hook لإدارة حالة الفلاتر والبحث والتصفح عبر URL searchParams
 * يدعم استخدام router.replace مع { scroll: false } لمنع اهتزاز الشاشة
 */
export function useDirectoryUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentCategory = searchParams.get("category") || "";
  const currentArea = searchParams.get("area") || "";
  const currentQuery = searchParams.get("q") || "";
  const currentPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  const updateFilters = useCallback(
    (updates: Partial<DirectoryFilterParams>) => {
      const params = new URLSearchParams(searchParams.toString());

      if (updates.category !== undefined) {
        if (updates.category) {
          params.set("category", updates.category);
        } else {
          params.delete("category");
        }
        // إعادة الصفحة للأولى عند تغيير الفلتر
        params.delete("page");
      }

      if (updates.area !== undefined) {
        if (updates.area) {
          params.set("area", updates.area);
        } else {
          params.delete("area");
        }
        params.delete("page");
      }

      if (updates.q !== undefined) {
        const trimmed = updates.q.trim();
        if (trimmed) {
          params.set("q", trimmed);
        } else {
          params.delete("q");
        }
        params.delete("page");
      }

      if (updates.page !== undefined) {
        if (updates.page > 1) {
          params.set("page", String(updates.page));
        } else {
          params.delete("page");
        }
      }

      const queryString = params.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

      startTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    },
    [pathname, router, searchParams]
  );

  const resetFilters = useCallback(() => {
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  }, [pathname, router]);

  const hasActiveFilters = Boolean(currentCategory || currentArea || currentQuery || currentPage > 1);

  return {
    category: currentCategory,
    area: currentArea,
    q: currentQuery,
    page: currentPage,
    isPending,
    updateFilters,
    resetFilters,
    hasActiveFilters,
  };
}
