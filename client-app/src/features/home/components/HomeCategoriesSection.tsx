"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutGrid, ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import { getCategoryColorVar } from "@/lib/utils";
import { getCategoryIcon } from "@/features/categories/utils";
import type { Category } from "@/features/categories/types";

export interface HomeCategoriesSectionProps {
  categories: Category[];
}

const INITIAL_VISIBLE_COUNT = 8;

export function HomeCategoriesSection({
  categories,
}: HomeCategoriesSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const hasMore = categories.length > INITIAL_VISIBLE_COUNT;
  const visibleCategories = isExpanded
    ? categories
    : categories.slice(0, INITIAL_VISIBLE_COUNT);
  const remainingCount = categories.length - INITIAL_VISIBLE_COUNT;

  return (
    <section aria-labelledby="home-categories-title" className="space-y-4">
      {/* رأس السكشن */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 text-start">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
            <LayoutGrid className="size-4 shrink-0" aria-hidden="true" />
            <span>التخصصات المتاحة بالسويس</span>
          </div>
          <h2
            id="home-categories-title"
            className="text-xl sm:text-2xl font-bold text-foreground"
          >
            إيه التخصص اللي <span className="text-accent">محتاجه</span> النهارده؟
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            تصفح أبرز المهن والخدمات المتاحة في السويس واطلب الصنايعي المعتمد بضغطة واحدة
          </p>
        </div>

        <Link
          href="/categories"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-accent hover:underline decoration-accent underline-offset-4 self-start sm:self-auto"
        >
          <span>عرض كل التصنيفات</span>
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {/* شبكة التصنيفات البارزة */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {visibleCategories.map((cat, index) => {
          const Icon = getCategoryIcon(cat.icon, cat.slug, cat.name);
          const colorVar = getCategoryColorVar(cat.sort_order);
          const isExtra = index >= INITIAL_VISIBLE_COUNT;

          return (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className={`group flex flex-col items-center justify-center gap-2.5 rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-5 shadow-[var(--card-shadow)] text-center transition-all duration-200 hover:-translate-y-1 hover:border-accent hover:shadow-md active:scale-[0.98] ${
                isExtra ? "animate-in fade-in-50 duration-200" : ""
              }`}
            >
              <div
                className="flex size-12 sm:size-14 items-center justify-center rounded-2xl shadow-2xs transition-transform duration-200 group-hover:scale-110"
                style={{
                  backgroundColor: `color-mix(in srgb, var(${colorVar}) 15%, transparent)`,
                  color: `var(${colorVar})`,
                }}
              >
                <Icon className="size-6 sm:size-7" strokeWidth={2} aria-hidden="true" />
              </div>

              <span className="text-sm sm:text-base font-bold text-foreground group-hover:text-accent transition-colors truncate max-w-full">
                {cat.name}
              </span>
            </Link>
          );
        })}
      </div>

      {/* زر التوسيع / الطي عند توفر أكثر من 8 تخصصات */}
      {hasMore ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-elevated border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-popover hover:border-accent/40 transition-all active:scale-[0.98] cursor-pointer shadow-xs"
          >
            {isExpanded ? (
              <>
                <span>عرض تخصصات أقل</span>
                <ChevronUp className="size-4 text-muted-foreground" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>
                  عرض باقي التخصصات{" "}
                  <span dir="ltr" className="tabular-nums">
                    (+{remainingCount})
                  </span>
                </span>
                <ChevronDown className="size-4 text-accent" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      ) : (
        /* زر إضافي للوصول لكل التخصصات على الموبايل في حال عدم وجود فائض تخصصات */
        <div className="text-center pt-2 sm:hidden">
          <Link
            href="/categories"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-elevated border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-popover transition-colors shadow-xs"
          >
            <span>عرض كل المهن والتصنيفات</span>
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
