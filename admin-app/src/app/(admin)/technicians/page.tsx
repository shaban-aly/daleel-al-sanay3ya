import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchTechnicians } from "@/features/technicians/queries";
import { fetchCategories, fetchAreas } from "@/features/taxonomy/queries";
import {
  getContactOverrideSetting,
  getExpiringSoonDaysSetting,
} from "@/features/settings/queries";
import { TechniciansManager } from "@/features/technicians/components";

export const metadata = {
  title: "الصنايعية والتوثيق — لوحة الإدارة",
  description: "مراجعة بطاقات الصنايعية، التوثيق، وإدارة الاشتراكات والتفعيل",
};

interface TechniciansPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function pickSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * صفحة إدارة الصنايعية والتوثيق (Thin Page - Server Component)
 * تطبق مبادئ Next.js 16+ وفصل المسؤوليات المعماري:
 * لا اتصال مباشر بقاعدة البيانات، جلب البيانات بالتوازي عبر queries.ts والتفاعل عبر TechniciansManager
 */
export default async function TechniciansPage(props: TechniciansPageProps) {
  await connection();
  const params = await props.searchParams;

  const [technicians, categories, areas, expiringSoonDays, contactOverride] =
    await Promise.all([
      fetchTechnicians(),
      fetchCategories(),
      fetchAreas(),
      getExpiringSoonDaysSetting(),
      getContactOverrideSetting(),
    ]);

  const initialTab = pickSingleParam(params.tab);
  const initialCategory = pickSingleParam(params.category);
  const initialArea = pickSingleParam(params.area);
  const initialSub = pickSingleParam(params.sub);
  const initialQuery = pickSingleParam(params.q);
  const initialPage = Number(pickSingleParam(params.page)) || 1;
  const initialModal = pickSingleParam(params.modal);
  const initialModalId = pickSingleParam(params.id);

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
          categories={categories}
          areas={areas}
          expiringSoonDays={expiringSoonDays}
          isGlobalContactOverrideEnabled={contactOverride.enabled}
          initialTab={initialTab}
          initialCategory={initialCategory}
          initialArea={initialArea}
          initialSub={initialSub}
          initialQuery={initialQuery}
          initialPage={initialPage}
          initialModal={initialModal}
          initialModalId={initialModalId}
        />
      </Suspense>
    </div>
  );
}
