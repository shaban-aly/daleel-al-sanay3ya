"use client";

import { useRouter } from "next/navigation";
import { SlidersHorizontal, MapPin } from "lucide-react";
import { getCategoryIcon } from "@/features/categories/utils";
import type { SearchCategoryItem, SearchAreaItem } from "../types";
import { buildSearchUrl } from "../utils";
import { SearchVerifiedToggle } from "./SearchVerifiedToggle";

interface SearchSidebarProps {
  categories: SearchCategoryItem[];
  areas: SearchAreaItem[];
  currentQuery?: string;
  currentCategory?: string;
  currentArea?: string;
  currentSort?: string;
  currentVerified?: boolean;
}

const SORT_OPTIONS = [
  { value: "recent", label: "الأحدث" },
  { value: "rating", label: "الأعلى تقييماً" },
  { value: "name", label: "بالاسم" },
] as const;

export function SearchSidebar({
  categories,
  areas,
  currentQuery = "",
  currentCategory = "",
  currentArea = "",
  currentSort = "recent",
  currentVerified = false,
}: SearchSidebarProps) {
  const router = useRouter();
  const normalizedSort =
    currentSort === "rating" || currentSort === "name" ? currentSort : "recent";

  const activeCount =
    (currentCategory ? 1 : 0) +
    (currentArea ? 1 : 0) +
    (currentVerified ? 1 : 0) +
    (normalizedSort !== "recent" ? 1 : 0);

  const currentUrlState = {
    q: currentQuery,
    category: currentCategory,
    area: currentArea,
    sort: normalizedSort,
    verifiedOnly: currentVerified,
  };

  const handleSortSelect = (sortValue: string) => {
    router.push(buildSearchUrl(currentUrlState, { sort: sortValue }), { scroll: false });
  };

  const handleCategorySelect = (slug: string) => {
    const nextCat = currentCategory === slug ? "" : slug;
    router.push(buildSearchUrl(currentUrlState, { category: nextCat }), { scroll: false });
  };

  const handleAreaSelect = (slug: string) => {
    const nextArea = currentArea === slug ? "" : slug;
    router.push(buildSearchUrl(currentUrlState, { area: nextArea }), { scroll: false });
  };

  const handleVerifiedToggle = () => {
    router.push(buildSearchUrl(currentUrlState, { verifiedOnly: !currentVerified }), {
      scroll: false,
    });
  };

  const handleClearAll = () => {
    router.push(
      buildSearchUrl(currentUrlState, {
        category: "",
        area: "",
        sort: "recent",
        verifiedOnly: false,
      }),
      { scroll: false }
    );
  };

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-xs max-h-[calc(100vh-7rem)] overflow-y-auto custom-scrollbar">
      {/* رأس السايدبار */}
      <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-border">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">
            تصفية النتائج
          </h2>
          {activeCount > 0 && (
            <span
              dir="ltr"
              className="flex min-w-5 h-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-on-accent tabular-nums font-mono"
            >
              {activeCount}
            </span>
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs font-semibold text-muted-foreground hover:text-danger transition-colors cursor-pointer"
          >
            مسح الكل
          </button>
        )}
      </div>

      <div className="space-y-5">
        {/* فلتر التوثيق اليدوي */}
        <div>
          <h3 className="text-sm font-bold text-foreground mb-2.5 flex items-center gap-1.5">
            <span className="h-3.5 w-1 rounded-full bg-action inline-block" />
            <span>حالة التوثيق</span>
          </h3>
          <SearchVerifiedToggle
            checked={currentVerified}
            onToggle={handleVerifiedToggle}
            fullWidth
          />
        </div>

        <div className="border-t border-border" />

        {/* قسم ترتيب النتائج */}
        <div>
          <h3 className="text-sm font-bold text-foreground mb-2.5 flex items-center gap-1.5">
            <span className="h-3.5 w-1 rounded-full bg-accent inline-block" />
            <span>ترتيب النتائج</span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {SORT_OPTIONS.map((opt) => {
              const isActive = normalizedSort === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSortSelect(opt.value)}
                  aria-pressed={isActive}
                  className={`inline-flex min-h-8 items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "border-accent bg-accent text-on-accent shadow-xs"
                      : "border-border bg-background text-foreground hover:border-accent hover:text-accent"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border" />

        {/* قسم التخصص */}
        <div>
          <h3 className="text-sm font-bold text-foreground mb-2.5 flex items-center gap-1.5">
            <span className="h-3.5 w-1 rounded-full bg-accent inline-block" />
            <span>التخصص</span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleCategorySelect("")}
              className={`inline-flex min-h-8 items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                !currentCategory
                  ? "border-accent bg-accent text-on-accent shadow-xs"
                  : "border-border bg-background text-foreground hover:border-accent hover:text-accent"
              }`}
            >
              الكل
            </button>
            {categories.map((cat) => {
              const isActive = currentCategory === cat.slug || currentCategory === cat.id;
              const Icon = getCategoryIcon(null, cat.slug, cat.name);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.slug)}
                  className={`inline-flex min-h-8 items-center gap-1.5 justify-center rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "border-accent bg-accent text-on-accent shadow-xs"
                      : "border-border bg-background text-foreground hover:border-accent hover:text-accent"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border" />

        {/* قسم المنطقة */}
        <div>
          <h3 className="text-sm font-bold text-foreground mb-2.5 flex items-center gap-1.5">
            <span className="h-3.5 w-1 rounded-full bg-action inline-block" />
            <span>المنطقة</span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleAreaSelect("")}
              className={`inline-flex min-h-8 items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                !currentArea
                  ? "border-action bg-action text-on-action shadow-xs"
                  : "border-border bg-background text-foreground hover:border-action hover:text-foreground hover:bg-action/10"
              }`}
            >
              الكل
            </button>
            {areas.map((a) => {
              const isActive = currentArea === a.slug || currentArea === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => handleAreaSelect(a.slug)}
                  className={`inline-flex min-h-8 items-center gap-1 justify-center rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "border-action bg-action text-on-action shadow-xs"
                      : "border-border bg-background text-foreground hover:border-action hover:text-foreground hover:bg-action/10"
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{a.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
