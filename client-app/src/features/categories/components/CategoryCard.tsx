import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCategoryColorVar } from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";
import type { CategoryWithCount } from "../types";

export interface CategoryCardProps {
  category: CategoryWithCount;
}

export function CategoryCard({ category }: CategoryCardProps) {
  const colorVar = getCategoryColorVar(category.sort_order);

  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group flex flex-col items-center justify-center gap-2.5 rounded-[var(--radius-card)] border border-border bg-card p-3.5 text-center shadow-[var(--card-shadow)] transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-md active:scale-[0.98] sm:flex-row sm:items-center sm:justify-between sm:gap-3.5 sm:p-4 sm:text-start"
    >
      {/* الأيقونة */}
      <div
        className="flex size-11 sm:size-12 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-110 shadow-2xs"
        style={{
          backgroundColor: `color-mix(in srgb, var(${colorVar}) 15%, transparent)`,
          color: `var(${colorVar})`,
        }}
      >
        <CategoryIcon
          icon={category.icon}
          slug={category.slug}
          name={category.name}
          className="size-5 sm:size-6"
          strokeWidth={2}
        />
      </div>

      {/* نصوص الكارت — على الموبايل في المنتصف، على الديسكتوب والتابلت تأخذ المساحة */}
      <div className="min-w-0 flex-1 w-full text-center sm:text-start">
        <h3 className="text-xs sm:text-sm font-bold text-foreground group-hover:text-accent transition-colors leading-tight line-clamp-2 sm:truncate sm:text-base">
          {category.name}
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground font-medium">
          <span dir="ltr" className="tabular-nums font-mono">
            {category.count}
          </span>{" "}
          صنايعي موثّق
        </p>
      </div>

      {/* سهم التوجيه — مخفي على الموبايل، ظاهر على التابلت والديسكتوب */}
      <div className="hidden sm:flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/5 text-muted-foreground transition-all duration-300 group-hover:bg-accent/15 group-hover:text-accent group-hover:-translate-x-0.5">
        <ArrowLeft className="size-4" strokeWidth={2.2} aria-hidden="true" />
      </div>
    </Link>
  );
}
