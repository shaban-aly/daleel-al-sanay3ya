import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  fetchCategories,
  fetchAreas,
  fetchTaxonomyUsageCounts,
  TaxonomyManager,
} from "@/features/taxonomy";

export const metadata = {
  title: "المهن والمناطق — لوحة الإدارة",
  description: "إدارة وتصنيف المهن والمناطق المعتمدة في دليل الصنايعية",
};

interface TaxonomyPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function pickSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * صفحة إدارة المهن والمناطق (Thin Page - Server Component)
 * تجلب البيانات المرجعية وتمررها لمكون العرض والإدارة
 */
export default async function TaxonomyPage(props: TaxonomyPageProps) {
  await connection();
  const params = await props.searchParams;

  const [categories, areas, usageCounts] = await Promise.all([
    fetchCategories(),
    fetchAreas(),
    fetchTaxonomyUsageCounts(),
  ]);

  const enrichedCategories = categories.map((cat) => ({
    ...cat,
    technicians_count: usageCounts.categoryCounts[cat.id] ?? 0,
  }));

  const enrichedAreas = areas.map((area) => ({
    ...area,
    technicians_count: usageCounts.areaCounts[area.id] ?? 0,
  }));

  const rawTab = pickSingleParam(params.tab);
  const initialTab: "categories" | "areas" =
    rawTab === "areas" ? "areas" : "categories";

  const rawStatus = pickSingleParam(params.status);
  const initialStatus: "all" | "active" | "inactive" =
    rawStatus === "active" || rawStatus === "inactive" ? rawStatus : "all";

  const initialQuery = pickSingleParam(params.q) ?? "";
  const initialModal = pickSingleParam(params.modal) ?? null;
  const initialModalId = pickSingleParam(params.id) ?? null;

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
          initialCategories={enrichedCategories}
          initialAreas={enrichedAreas}
          initialTab={initialTab}
          initialStatus={initialStatus}
          initialQuery={initialQuery}
          initialModal={initialModal}
          initialModalId={initialModalId}
        />
      </Suspense>
    </div>
  );
}
