import Link from "next/link";
import { Briefcase } from "lucide-react";
import { CategoryCard } from "./CategoryCard";
import { CategoryHeader } from "./CategoryHeader";
import type { CategoryWithCount } from "../types";

export interface AllCategoriesGridProps {
  categories: CategoryWithCount[];
  stats: {
    categories: number;
    technicians: number;
    areas: number;
  };
}

export function AllCategoriesGrid({
  categories,
  stats,
}: AllCategoriesGridProps) {
  const activeCount = categories.filter((c) => (c.count ?? 0) > 0).length;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* هيدر الصفحة مع Breadcrumb والإحصائيات السريعة */}
      <CategoryHeader
        categoriesCount={categories.length || stats.categories}
        totalTechnicians={stats.technicians}
        activeCount={activeCount}
      />

      {/* شبكة التصنيفات المتجاوبة أو حالة الفراغ */}
      {categories.length > 0 ? (
        <section
          aria-label="قائمة التصنيفات والمهن الحرفية"
          className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4"
        >
          <h2 className="sr-only">قائمة المهن والتخصصات الحرفية بالسويس</h2>
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </section>
      ) : (
        <div className="rounded-[var(--radius-card)] border border-dashed border-border-strong bg-card p-8 sm:p-12 text-center space-y-3 shadow-2xs">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-elevated text-muted-foreground">
            <Briefcase className="size-6" aria-hidden="true" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-foreground">
            لا توجد تخصصات متاحة حالياً
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            جاري إضافة وتحديث المهن الحرفية والتخصصات المتاحة بالسويس قريباً.
          </p>
          <div className="pt-2 flex items-center justify-center">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs sm:text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity"
            >
              العودة للرئيسية
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
