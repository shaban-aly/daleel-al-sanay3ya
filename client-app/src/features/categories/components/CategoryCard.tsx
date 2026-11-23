import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCategoryColorVar } from "@/lib/utils";
import { getCategoryIcon } from "../utils";
import type { CategoryWithCount } from "../types";

export interface CategoryCardProps {
  category: CategoryWithCount;
}

export function CategoryCard({ category }: CategoryCardProps) {
  const Icon = getCategoryIcon(category.icon, category.slug, category.name);
  const colorVar = getCategoryColorVar(category.sort_order);

  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group flex items-center justify-between gap-3.5 rounded-[var(--radius-card)] border border-border bg-card p-3.5 sm:p-4 shadow-[var(--card-shadow)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-md active:scale-[0.98]"
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* صندوق الأيقونة بتدرج لوني يعتمد على المتغير الدلالي للمهنة */}
        <div
          className="flex size-11 sm:size-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
          style={{
            backgroundColor: `var(${colorVar})`,
            color: "#ffffff",
          }}
        >
          <Icon className="size-5 sm:size-6" strokeWidth={2} aria-hidden="true" />
        </div>

        {/* نصوص الكارت */}
        <div className="min-w-0 text-start">
          <h3 className="text-sm sm:text-base font-bold text-foreground group-hover:text-accent transition-colors truncate">
            {category.name}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground font-medium">
            <span dir="ltr" className="tabular-nums font-mono">
              {category.count}
            </span>{" "}
            صنايعي موثّق
          </p>
        </div>
      </div>

      {/* سهم التوجيه */}
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-all group-hover:text-accent group-hover:-translate-x-1">
        <ArrowLeft className="size-4" strokeWidth={2.2} aria-hidden="true" />
      </div>
    </Link>
  );
}
