import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  fetchCategories,
  fetchAreas,
  TaxonomyManager,
} from "@/features/taxonomy";

export const metadata = {
  title: "المهن والمناطق — لوحة الإدارة",
  description: "إدارة وتصنيف المهن والمناطق المعتمدة في دليل الصنايعية",
};

interface TaxonomyPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/**
 * صفحة إدارة المهن والمناطق (Thin Page - Server Component)
 * تجلب البيانات المرجعية وتمررها لمكون العرض والإدارة
 */
export default async function TaxonomyPage(props: TaxonomyPageProps) {
  await connection();
  await props.searchParams;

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

      <Suspense
        fallback={
          <div className="p-8 text-center text-sm text-muted-foreground">
            جاري تحميل البيانات...
          </div>
        }
      >
        <TaxonomyManager
          initialCategories={categories}
          initialAreas={areas}
        />
      </Suspense>
    </div>
  );
}
