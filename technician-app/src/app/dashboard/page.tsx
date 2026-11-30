import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui";
import { getClientAppUrl } from "@/lib/constants";
import { getPublicAppSettings } from "@/lib/settings";
import {
  RoleConflictCard,
  requireOnboardedTechnician,
} from "@/features/auth";
import {
  DashboardView,
  getDashboardData,
  type DashboardTab,
} from "@/features/dashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "لوحة تحكم الصنايعي",
  robots: { index: false, follow: false },
};

const VALID_TABS = new Set<DashboardTab>([
  "overview",
  "profile",
  "subscription",
  "reviews",
]);

function parseDashboardTab(rawTab?: string): DashboardTab {
  if (rawTab && VALID_TABS.has(rawTab as DashboardTab)) {
    return rawTab as DashboardTab;
  }
  return "overview";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [guard, resolvedSearchParams] = await Promise.all([
    requireOnboardedTechnician(),
    searchParams,
  ]);

  if (!guard.ok) {
    if (guard.status === "role_conflict") {
      return (
        <RoleConflictCard
          blockedRole={guard.blockedRole}
          email={guard.email}
        />
      );
    }

    return (
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <Card className="border-danger/30 p-6 text-center space-y-3">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertCircle className="size-6" strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            تعذر التحقق من صلاحية الحساب
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            يرجى إعادة المحاولة بعد لحظات.
          </p>
        </Card>
      </div>
    );
  }

  const publicSettings = await getPublicAppSettings();
  const data = await getDashboardData(
    guard.supabase,
    guard.user.id,
    publicSettings.expiringSoonDays
  );
  if (!data) {
    redirect("/onboarding");
  }

  const activeTab = parseDashboardTab(resolvedSearchParams.tab);
  const clientAppUrl = getClientAppUrl();

  return (
    <DashboardView
      data={data}
      activeTab={activeTab}
      clientAppUrl={clientAppUrl}
      publicSettings={publicSettings}
    />
  );
}
