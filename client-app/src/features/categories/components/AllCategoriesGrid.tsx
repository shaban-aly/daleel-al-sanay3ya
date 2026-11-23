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

      {/* شبكة التصنيفات المتجاوبة */}
      <section
        aria-label="قائمة التصنيفات والمهن الحرفية"
        className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4"
      >
        {categories.map((cat) => (
          <CategoryCard key={cat.id} category={cat} />
        ))}
      </section>
    </div>
  );
}
