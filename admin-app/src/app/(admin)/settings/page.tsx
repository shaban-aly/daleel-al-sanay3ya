import { Suspense } from "react";
import { connection } from "next/server";
import {
  getAdminAppSettings,
  getAdminSubscriptionPlans,
  SettingsManager,
  type SettingsTab,
} from "@/features/settings";

export const metadata = {
  title: "الإعدادات والباقات — لوحة الإدارة",
  description: "إدارة باقات الاشتراك وإعدادات المنصة العامة",
};

interface SettingsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function pickSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * صفحة الإعدادات والباقات (Thin Page - Server Component)
 * تجلب البيانات المرجعية وتمررها لمكون الإدارة
 */
export default async function SettingsPage(props: SettingsPageProps) {
  await connection();
  const params = await props.searchParams;

  const [initialPlans, initialSettings] = await Promise.all([
    getAdminSubscriptionPlans(),
    getAdminAppSettings(),
  ]);

  const rawTab = pickSingleParam(params.tab);
  const activeTab: SettingsTab = rawTab === "platform" ? "platform" : "plans";
  const modal = pickSingleParam(params.modal) ?? null;
  const editCode = pickSingleParam(params.code) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            الإعدادات والباقات
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            تعديل أسعار ومدد باقات الاشتراك وإعدادات التواصل والدفع للمنصة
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
        <SettingsManager
          initialPlans={initialPlans}
          initialSettings={initialSettings}
          activeTab={activeTab}
          modal={modal}
          editCode={editCode}
        />
      </Suspense>
    </div>
  );
}
