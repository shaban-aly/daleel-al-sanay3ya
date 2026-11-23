import Link from "next/link";
import { LayoutGrid, ArrowLeft } from "lucide-react";
import { getCategoryColorVar } from "@/lib/utils";
import { getCategoryIcon } from "@/features/categories/utils";
import type { CategoryWithCount } from "@/features/categories/types";

export interface HomeCategoriesSidebarProps {
  categories: CategoryWithCount[];
  className?: string;
}

export function HomeCategoriesSidebar({
  categories,
  className = "",
}: HomeCategoriesSidebarProps) {
  return (
    <aside
      id="home-categories-sidebar"
      aria-label="قائمة التخصصات المتاحة"
      className={`hidden lg:block w-72 xl:w-80 shrink-0 sticky top-24 self-start rounded-2xl border border-border bg-card p-4 shadow-[var(--card-shadow)] transition-all ${className}`}
    >
      {/* رأس السايدبار */}
      <div className="flex items-center justify-between border-b border-border pb-3.5 mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-foreground">
            التخصصات المتاحة
          </h2>
        </div>
        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-bold text-accent">
          <span dir="ltr" className="tabular-nums font-mono">
            {categories.length}
          </span>{" "}
          مهنة
        </span>
      </div>

      {/* قائمة التخصصات العمودية مع سكرول داخلي نحيف */}
      <nav
        aria-label="روابط المهن"
        className="max-h-[calc(100vh-16rem)] overflow-y-auto custom-scrollbar flex flex-col gap-1 -me-1 pe-1"
      >
        {categories.map((category) => {
          const Icon = getCategoryIcon(category.icon, category.slug, category.name);
          const colorVar = getCategoryColorVar(category.sort_order);

          return (
            <Link
              key={category.slug}
              href={`/categories/${category.slug}`}
              className="group flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-start transition-all hover:bg-accent/10 hover:-translate-x-0.5 active:scale-[0.99]"
            >
              {/* الأيقونة والاسم */}
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-2xs transition-transform duration-200 group-hover:scale-110"
                  style={{
                    backgroundColor: `color-mix(in srgb, var(${colorVar}) 15%, transparent)`,
                    color: `var(${colorVar})`,
                  }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="truncate text-sm font-bold text-foreground transition-colors group-hover:text-accent">
                  {category.name}
                </span>
              </div>

              {/* العداد والسهم */}
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-xs font-medium text-muted-foreground">
                  <span dir="ltr" className="tabular-nums font-mono">
                    {category.count ?? 0}
                  </span>
                </span>
                <ArrowLeft
                  className="h-3 w-3 text-muted-foreground transition-all duration-200 group-hover:text-accent group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </Link>
          );
        })}
      </nav>

      {/* رابط استعراض جميع التخصصات */}
      <div className="mt-3 pt-3 border-t border-border">
        <Link
          href="/categories"
          className="group/btn flex items-center justify-center gap-1.5 w-full rounded-xl py-2 px-3 text-xs font-bold text-foreground hover:bg-accent/10 hover:text-accent transition-colors"
        >
          <span>عرض جميع التخصصات</span>
          <ArrowLeft
            className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-hover/btn:-translate-x-1 group-hover/btn:text-accent"
            aria-hidden="true"
          />
        </Link>
      </div>
    </aside>
  );
}
