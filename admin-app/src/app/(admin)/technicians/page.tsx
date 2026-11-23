import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchTechnicians } from "@/features/technicians/queries";
import { fetchCategories, fetchAreas } from "@/features/taxonomy/queries";
import { TechniciansManager } from "@/features/technicians/components";

export const metadata = {
  title: "الصنايعية والتوثيق — لوحة الإدارة",
  description: "مراجعة بطاقات الصنايعية، التوثيق، وإدارة الاشتراكات والتفعيل",
};

interface TechniciansPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/**
 * صفحة إدارة الصنايعية والتوثيق (Thin Page - Server Component)
 * تطبق مبادئ Next.js 16+ وفصل المسؤوليات المعماري:
 * لا اتصال مباشر بقاعدة البيانات، جلب البيانات بالتوازي عبر queries.ts والتفاعل عبر TechniciansManager
 */
export default async function TechniciansPage(props: TechniciansPageProps) {
  await connection();
  await props.searchParams;

  const [technicians, categories, areas] = await Promise.all([
    fetchTechnicians(),
    fetchCategories(),
    fetchAreas(),
  ]);

  const activeCategories = categories.filter((c) => c.is_active);
  const activeAreas = areas.filter((a) => a.is_active);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            الصنايعية والتوثيق
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            مراجعة وفحص بطاقات الرقم القومي، اعتماد الحسابات، وإدارة الاشتراكات والتفعيل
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
        <TechniciansManager
          initialTechnicians={technicians}
          categories={activeCategories}
          areas={activeAreas}
        />
      </Suspense>
    </div>
  );
}
