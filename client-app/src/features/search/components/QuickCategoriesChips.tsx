"use client";

import Link from "next/link";
import { getCategoryIcon } from "@/features/categories/utils";
import { getCategoryColorVar } from "@/lib/utils";

export interface QuickCategory {
  slug: string;
  name: string;
  sortOrder: number;
}

export interface QuickCategoriesChipsProps {
  quickCategories: QuickCategory[];
  onSelectCategory: (name: string) => void;
  className?: string;
}

export function QuickCategoriesChips({
  quickCategories,
  onSelectCategory,
  className = "",
}: QuickCategoriesChipsProps) {
  return (
    <div className={className}>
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
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground transition-all hover:border-accent hover:bg-accent/5 active:scale-95 shadow-2xs"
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
  );
}
