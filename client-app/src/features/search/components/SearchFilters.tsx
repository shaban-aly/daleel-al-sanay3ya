"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, ChevronDown, X } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import type { SearchCategoryItem, SearchAreaItem } from "../types";
import { buildSearchUrl } from "../utils";
import {
  SearchFiltersSheetContent,
  type SearchFilterDraft,
} from "./SearchFiltersSheetContent";

interface SearchFiltersProps {
  categories: SearchCategoryItem[];
  areas: SearchAreaItem[];
  currentQuery?: string;
  currentCategory?: string;
  currentArea?: string;
  currentSort?: string;
  currentVerified?: boolean;
}

export function SearchFilters({
  categories,
  areas,
  currentQuery = "",
  currentCategory = "",
  currentArea = "",
  currentSort = "recent",
  currentVerified = false,
}: SearchFiltersProps) {
  const router = useRouter();
  const [openSheet, setOpenSheet] = useState(false);
  const [draft, setDraft] = useState<SearchFilterDraft>({
    category: currentCategory,
    area: currentArea,
    sort: currentSort,
    verifiedOnly: currentVerified,
  });

  const activeCount =
    (currentQuery ? 1 : 0) +
    (currentCategory ? 1 : 0) +
    (currentArea ? 1 : 0) +
    (currentVerified ? 1 : 0) +
    (currentSort && currentSort !== "recent" ? 1 : 0);
  const draftCount =
    (draft.category ? 1 : 0) +
    (draft.area ? 1 : 0) +
    (draft.verifiedOnly ? 1 : 0) +
    (draft.sort && draft.sort !== "recent" ? 1 : 0);

  const currentUrlState = {
    q: currentQuery,
    category: currentCategory,
    area: currentArea,
    sort: currentSort,
    verifiedOnly: currentVerified,
  };

  const selectedCategoryName = categories.find((c) => c.slug === currentCategory || c.id === currentCategory)?.name;
  const selectedAreaName = areas.find((a) => a.slug === currentArea || a.id === currentArea)?.name;

  const handleOpen = () => {
    setDraft({ category: currentCategory, area: currentArea, sort: currentSort, verifiedOnly: currentVerified });
    setOpenSheet(true);
  };

  const applyFilters = (closeSheet: () => void) => {
    closeSheet();
    router.push(
      buildSearchUrl(currentUrlState, {
        category: draft.category,
        area: draft.area,
        sort: draft.sort,
        verifiedOnly: draft.verifiedOnly,
      }),
      { scroll: false }
    );
  };

  const removeFilter = (key: "q" | "category" | "area" | "sort" | "verifiedOnly") => {
    router.push(
      buildSearchUrl(currentUrlState, {
        [key]: key === "sort" ? "recent" : key === "verifiedOnly" ? false : "",
      }),
      { scroll: false }
    );
  };

  const clearAll = () => {
    router.push(
      buildSearchUrl(
        { q: "", category: "", area: "", sort: "recent", verifiedOnly: false },
        { q: "", category: "", area: "", sort: "recent", verifiedOnly: false }
      ),
      { scroll: false }
    );
  };

  return (
    <div className="mb-6 space-y-3">
      {/* زر فتح الفلاتر على الموبايل */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={handleOpen}
          className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border px-4 text-sm font-bold shadow-xs transition-all active:scale-[0.99] cursor-pointer ${
            activeCount > 0 ? "border-accent/40 bg-accent/5 text-foreground" : "border-border bg-card text-foreground hover:border-accent/60"
          }`}
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>تصفية النتائج والفلاتر</span>
          </span>
          <span className="flex items-center gap-2">
            {activeCount > 0 && (
              <span dir="ltr" className="flex min-w-5 h-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-on-accent tabular-nums font-mono">
                {activeCount}
              </span>
            )}
            <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* شريط الكبسولات النشطة سريعة الإلغاء */}
      {activeCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="font-bold text-muted-foreground">الفلاتر المطبقة:</span>
          {currentQuery && (
            <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-accent/40 bg-accent/10 ps-3 pe-1.5 py-1 font-semibold text-accent">
              <span>بحث: «{currentQuery}»</span>
              <button type="button" onClick={() => removeFilter("q")} aria-label="إلغاء فلتر البحث" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-2 before:content-[''] hover:text-danger transition-colors cursor-pointer">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          )}
          {selectedCategoryName && (
            <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-accent/40 bg-accent/10 ps-3 pe-1.5 py-1 font-semibold text-accent">
              <span>مهنة: {selectedCategoryName}</span>
              <button type="button" onClick={() => removeFilter("category")} aria-label="إلغاء فلتر التخصص" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-2 before:content-[''] hover:text-danger transition-colors cursor-pointer">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          )}
          {selectedAreaName && (
            <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-action/40 bg-action/15 ps-3 pe-1.5 py-1 font-semibold text-foreground">
              <span>حي: {selectedAreaName}</span>
              <button type="button" onClick={() => removeFilter("area")} aria-label="إلغاء فلتر الحي" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-2 before:content-[''] hover:text-danger transition-colors cursor-pointer">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          )}
          {currentSort && currentSort !== "recent" && (
            <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-accent/40 bg-accent/10 ps-3 pe-1.5 py-1 font-semibold text-accent">
              <span>
                الترتيب:{" "}
                {currentSort === "name"
                  ? "أبجدياً بالاسم"
                  : currentSort === "rating"
                  ? "الأعلى تقييماً"
                  : "الأحدث أولاً"}
              </span>
              <button type="button" onClick={() => removeFilter("sort")} aria-label="إلغاء فلتر الترتيب" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-2 before:content-[''] hover:text-danger transition-colors cursor-pointer">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          )}
          {currentVerified && (
            <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-action/40 bg-action/15 ps-3 pe-1.5 py-1 font-semibold text-foreground">
              <span>موثق فقط</span>
              <button type="button" onClick={() => removeFilter("verifiedOnly")} aria-label="إلغاء فلتر موثق فقط" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-2 before:content-[''] hover:text-danger transition-colors cursor-pointer">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          )}
          <button type="button" onClick={clearAll} className="inline-flex min-h-11 items-center text-xs font-semibold text-muted-foreground hover:text-danger transition-colors cursor-pointer px-2">
            مسح الكل
          </button>
        </div>
      )}

      {/* نافذة BottomSheet للموبايل */}
      <BottomSheet
        open={openSheet}
        onClose={() => setOpenSheet(false)}
        title="تصفية نتائج البحث"
        footer={(close) => (
          <div className="flex items-center gap-2.5">
            {draftCount > 0 && (
              <Button type="button" variant="secondary" onClick={() => setDraft({ category: "", area: "", sort: "recent", verifiedOnly: false })} className="shrink-0 min-h-11 px-4 text-xs font-bold">
                إعادة ضبط
              </Button>
            )}
            <Button type="button" onClick={() => applyFilters(close)} variant="primary" className="flex-1 min-h-11 text-xs font-bold">
              عرض النتائج {draftCount > 0 && (
                <span dir="ltr" className="tabular-nums font-mono">
                  ({draftCount})
                </span>
              )}
            </Button>
          </div>
        )}
      >
        <SearchFiltersSheetContent
          categories={categories}
          areas={areas}
          draft={draft}
          onDraftChange={setDraft}
        />
      </BottomSheet>
    </div>
  );
}
