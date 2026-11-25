"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, ChevronDown, X, MapPin, Check } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { getCategoryIcon } from "@/features/categories/utils";
import type { SearchCategoryItem, SearchAreaItem } from "../types";
import { buildSearchUrl } from "../utils";

interface SearchFiltersProps {
  categories: SearchCategoryItem[];
  areas: SearchAreaItem[];
  currentQuery?: string;
  currentCategory?: string;
  currentArea?: string;
  currentSort?: string;
}

export function SearchFilters({
  categories,
  areas,
  currentQuery = "",
  currentCategory = "",
  currentArea = "",
  currentSort = "recent",
}: SearchFiltersProps) {
  const router = useRouter();
  const [openSheet, setOpenSheet] = useState(false);
  const [draft, setDraft] = useState({ category: currentCategory, area: currentArea, sort: currentSort });

  useEffect(() => {
    setDraft({ category: currentCategory, area: currentArea, sort: currentSort });
  }, [currentCategory, currentArea, currentSort]);

  const activeCount =
    (currentQuery ? 1 : 0) +
    (currentCategory ? 1 : 0) +
    (currentArea ? 1 : 0) +
    (currentSort && currentSort !== "recent" ? 1 : 0);
  const draftCount =
    (draft.category ? 1 : 0) +
    (draft.area ? 1 : 0) +
    (draft.sort && draft.sort !== "recent" ? 1 : 0);

  const selectedCategoryName = categories.find((c) => c.slug === currentCategory || c.id === currentCategory)?.name;
  const selectedAreaName = areas.find((a) => a.slug === currentArea || a.id === currentArea)?.name;

  const handleOpen = () => {
    setDraft({ category: currentCategory, area: currentArea, sort: currentSort });
    setOpenSheet(true);
  };

  const applyFilters = () => {
    setOpenSheet(false);
    router.push(buildSearchUrl({ q: currentQuery, category: currentCategory, area: currentArea, sort: currentSort }, { category: draft.category, area: draft.area, sort: draft.sort }), { scroll: false });
  };

  const removeFilter = (key: "q" | "category" | "area" | "sort") => {
    router.push(buildSearchUrl({ q: currentQuery, category: currentCategory, area: currentArea, sort: currentSort }, { [key]: key === "sort" ? "recent" : "" }), { scroll: false });
  };

  const clearAll = () => {
    router.push(buildSearchUrl({ q: "", category: "", area: "", sort: "recent" }, { q: "", category: "", area: "", sort: "recent" }), { scroll: false });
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
              <button type="button" onClick={() => removeFilter("q")} aria-label="إلغاء فلتر البحث" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-1.5 before:content-[''] hover:text-danger transition-colors cursor-pointer">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          )}
          {selectedCategoryName && (
            <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-accent/40 bg-accent/10 ps-3 pe-1.5 py-1 font-semibold text-accent">
              <span>مهنة: {selectedCategoryName}</span>
              <button type="button" onClick={() => removeFilter("category")} aria-label="إلغاء فلتر التخصص" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-1.5 before:content-[''] hover:text-danger transition-colors cursor-pointer">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          )}
          {selectedAreaName && (
            <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-action/40 bg-action/15 ps-3 pe-1.5 py-1 font-semibold text-foreground">
              <span>حي: {selectedAreaName}</span>
              <button type="button" onClick={() => removeFilter("area")} aria-label="إلغاء فلتر الحي" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-1.5 before:content-[''] hover:text-danger transition-colors cursor-pointer">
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
              <button type="button" onClick={() => removeFilter("sort")} aria-label="إلغاء فلتر الترتيب" className="relative inline-flex size-7 items-center justify-center rounded-full before:absolute before:-inset-1.5 before:content-[''] hover:text-danger transition-colors cursor-pointer">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          )}
          <button type="button" onClick={clearAll} className="inline-flex min-h-9 items-center text-xs font-semibold text-muted-foreground hover:text-danger transition-colors cursor-pointer px-1.5">
            مسح الكل
          </button>
        </div>
      )}

      {/* نافذة BottomSheet للموبايل */}
      <BottomSheet
        open={openSheet}
        onClose={() => setOpenSheet(false)}
        title="تصفية نتائج البحث"
        footer={
          <div className="flex items-center gap-2.5">
            {draftCount > 0 && (
              <Button type="button" variant="secondary" onClick={() => setDraft({ category: "", area: "", sort: "recent" })} className="shrink-0 min-h-11 px-4 text-xs font-bold">
                إعادة ضبط
              </Button>
            )}
            <Button type="button" onClick={applyFilters} variant="primary" className="flex-1 min-h-11 text-xs font-bold">
              عرض النتائج {draftCount > 0 && (
                <span dir="ltr" className="tabular-nums font-mono">
                  ({draftCount})
                </span>
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          {/* قسم الترتيب */}
          <div>
            <div className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
              <span className="h-3.5 w-1 rounded-full bg-accent" />
              <span>ترتيب النتائج</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "recent", label: "الأحدث أولاً" },
                { value: "rating", label: "الأعلى تقييماً" },
                { value: "name", label: "أبجدياً بالاسم" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, sort: opt.value }))}
                  className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer ${
                    draft.sort === opt.value
                      ? "border-accent bg-accent/10 text-accent shadow-2xs"
                      : "border-border bg-background text-muted-foreground hover:border-accent hover:text-foreground"
                  }`}
                >
                  {draft.sort === opt.value && <Check className="h-3.5 w-3.5" />}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border" />

          {/* قسم التخصص */}
          <div>
            <div className="text-xs font-bold text-foreground mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-1 rounded-full bg-accent" />
                <span>التخصص</span>
              </span>
              {draft.category && (
                <span className="text-xs font-semibold text-accent bg-accent/10 rounded-md px-2 py-0.5">
                  {categories.find((c) => c.slug === draft.category || c.id === draft.category)?.name}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, category: "" }))}
                className={`inline-flex min-h-11 items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-all ${
                  !draft.category ? "border-accent bg-accent text-on-accent shadow-2xs" : "border-border bg-background text-foreground hover:border-accent"
                }`}
              >
                الكل
              </button>
              {categories.map((cat) => {
                const isActive = draft.category === cat.slug || draft.category === cat.id;
                const Icon = getCategoryIcon(null, cat.slug, cat.name);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, category: isActive ? "" : cat.slug }))}
                    className={`inline-flex min-h-11 items-center gap-1.5 justify-center rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-all ${
                      isActive ? "border-accent bg-accent text-on-accent shadow-2xs" : "border-border bg-background text-foreground hover:border-accent"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-border" />

          {/* قسم المنطقة */}
          <div>
            <div className="text-xs font-bold text-foreground mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-1 rounded-full bg-action" />
                <span>المنطقة</span>
              </span>
              {draft.area && (
                <span className="text-xs font-semibold bg-action text-on-action rounded-md px-2 py-0.5">
                  {areas.find((a) => a.slug === draft.area || a.id === draft.area)?.name}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, area: "" }))}
                className={`inline-flex min-h-11 items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-all ${
                  !draft.area ? "border-action bg-action text-on-action shadow-2xs" : "border-border bg-background text-foreground hover:border-action"
                }`}
              >
                الكل
              </button>
              {areas.map((a) => {
                const isActive = draft.area === a.slug || draft.area === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, area: isActive ? "" : a.slug }))}
                    className={`inline-flex min-h-11 items-center gap-1 justify-center rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-all ${
                      isActive ? "border-action bg-action text-on-action shadow-2xs" : "border-border bg-background text-foreground hover:border-action"
                    }`}
                  >
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    <span>{a.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
