import * as React from "react";
import { connection } from "next/server";
import { fetchCategories, fetchAreas } from "@/features/taxonomy/queries";
import { TaxonomyManager } from "@/features/taxonomy/TaxonomyManager";

export const metadata = {
  title: "المهن والمناطق — لوحة الإدارة",
  description: "إدارة وتصنيف المهن والمناطق المعتمدة في دليل الصنايعية",
};

/**
 * صفحة إدارة المهن والمناطق (Thin Page - Server Component)
 * تجلب البيانات المرجعية وتمررها لمكون العرض والإدارة
 */
export default async function TaxonomyPage() {
  await connection();

  const [categories, areas] = await Promise.all([
    fetchCategories(),
    fetchAreas(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            إدارة المهن والمناطق
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            إضافة وتعديل وتفعيل المهن والمناطق الجغرافية المعتمدة في دليل الصنايعية
          </p>
        </div>
      </div>

      <TaxonomyManager
        initialCategories={categories}
        initialAreas={areas}
      />
    </div>
  );
}
