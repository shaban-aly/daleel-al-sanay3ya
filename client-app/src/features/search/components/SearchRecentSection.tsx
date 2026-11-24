"use client";

import Link from "next/link";
import { Clock, X } from "lucide-react";
import { getCategoryIcon } from "@/features/categories/utils";
import { getCategoryColorVar } from "@/lib/utils";
import type { QuickCategory } from "./SearchEmptyState";

export interface SearchRecentSectionProps {
  searches: string[];
  quickCategories: QuickCategory[];
  onSelectSearch: (item: string) => void;
  onRemoveSearch: (item: string) => void;
  onClearSearches: () => void;
  onSelectCategory: (name: string) => void;
}

export function SearchRecentSection({
  searches,
  quickCategories,
  onSelectSearch,
  onRemoveSearch,
  onClearSearches,
  onSelectCategory,
}: SearchRecentSectionProps) {
  return (
    <div className="py-2 space-y-6 pb-6 md:pb-2">
      {searches.length > 0 && (
        <div>
          <div className="flex items-center justify-between pb-2 mb-1.5 border-b border-border/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
              <Clock className="size-3.5" aria-hidden="true" />
              <span>عمليات البحث الأخيرة</span>
            </div>
            <button
              type="button"
              onClick={onClearSearches}
              className="text-xs font-medium text-muted-foreground hover:text-danger transition-colors cursor-pointer"
            >
              مسح السجل
            </button>
          </div>

          <div className="flex flex-col divide-y divide-border/40">
            {searches.map((item) => (
              <div
                key={item}
                className="group flex items-center justify-between py-2 px-1 rounded-xl transition-colors hover:bg-card"
              >
                <button
                  type="button"
                  onClick={() => onSelectSearch(item)}
                  className="flex flex-1 items-center gap-2.5 text-start font-medium text-foreground hover:text-accent transition-colors cursor-pointer"
                >
                  <Clock className="size-4 text-muted-foreground shrink-0 group-hover:text-accent" aria-hidden="true" />
                  <span className="truncate text-sm sm:text-base">{item}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveSearch(item);
                  }}
                  aria-label={`حذف «${item}» من السجل`}
                  className="relative flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger cursor-pointer before:absolute before:-inset-1 before:content-['']"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* التخصصات الأكثر طلباً */}
      <div>
        <p className="mb-2.5 text-xs font-bold text-muted-foreground">
          التخصصات الأكثر طلباً في السويس
        </p>
        <div className="flex flex-wrap gap-2">
          {quickCategories.map((cat) => {
            const Icon = getCategoryIcon(undefined, cat.slug, cat.name);
            const colorVar = getCategoryColorVar(cat.sortOrder);
            return (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                onClick={() => onSelectCategory(cat.name)}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground transition-all hover:border-accent hover:bg-accent/5 active:scale-95 shadow-2xs"
              >
                <span
                  className="flex size-6 items-center justify-center rounded-md"
                  style={{
                    backgroundColor: `color-mix(in srgb, var(${colorVar}) 15%, transparent)`,
                    color: `var(${colorVar})`,
                  }}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <span>{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-border/70 bg-card/60 p-3.5 text-xs text-muted-foreground leading-relaxed">
        💡 <strong className="text-foreground">نصيحة:</strong> يمكنك البحث باسم الصنايعي، أو مهنته (سباك، نجار)، أو منطقته (الأربعين، بور توفيق، فيصل...).
      </div>
    </div>
  );
}
