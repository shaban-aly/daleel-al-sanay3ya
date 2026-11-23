import type { Metadata } from "next";
import Link from "next/link";
import { LayoutGrid, ArrowRight } from "lucide-react";
import { getCategoriesWithCounts, CategoryCard } from "@/features/categories";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `التصنيفات والمهن — ${APP_NAME}`,
  description: "تصفح جميع التخصصات والمهن الحرفية المتاحة في محافظة السويس وتواصل مباشرة مع أمهر الفنيين المعتمدين.",
};

export default async function CategoriesPage() {
  const categories = await getCategoriesWithCounts();

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* رأس الصفحة مع زر العودة للرئيسية */}
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          <span>العودة للرئيسية</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <LayoutGrid className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                التصنيفات والمهن الحرفية بالسويس
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                تصفح التخصصات المتاحة وتواصل فوراً مع أمهر الفنيين الموثقين
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold text-muted-foreground">
            إجمالي التخصصات:{" "}
            <span dir="ltr" className="tabular-nums font-mono text-foreground font-bold">
              {categories.length}
            </span>
          </div>
        </div>
      </div>

      {/* شبكة التصنيفات المتجاوبة */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {categories.map((cat) => (
          <CategoryCard key={cat.id} category={cat} />
        ))}
      </div>
    </div>
  );
}
