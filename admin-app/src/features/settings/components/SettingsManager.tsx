"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, CreditCard, SlidersHorizontal } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import type {
  AppSettingRow,
  PlanCode,
  SettingsTab,
  SubscriptionPlanRow,
} from "../types";
import { AppSettingsList } from "./AppSettingsList";
import { ContactOverrideCard } from "./ContactOverrideCard";
import { EditPlanModal } from "./EditPlanModal";
import { SubscriptionPlansList } from "./SubscriptionPlansList";
import { extractContactOverrideConfig } from "../utils";

const emptySubscribe = () => () => {};

export interface SettingsManagerProps {
  initialPlans: SubscriptionPlanRow[];
  initialSettings: AppSettingRow[];
  activeTab: SettingsTab;
  modal: string | null;
  editCode: string | null;
}

export const SettingsManager: React.FC<SettingsManagerProps> = ({
  initialPlans,
  initialSettings,
  activeTab: initialTab,
  modal: initialModal,
  editCode: initialEditCode,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [planFeedback, setPlanFeedback] = React.useState<string | null>(null);

  const isHydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const rawTab = isHydrated ? searchParams.get("tab") : initialTab;
  const activeTab: SettingsTab = rawTab === "platform" ? "platform" : "plans";

  const activeModal = isHydrated ? searchParams.get("modal") : initialModal;
  const activeCode = isHydrated ? searchParams.get("code") : initialEditCode;

  const editingPlan = React.useMemo(
    () =>
      activeTab === "plans" && activeModal === "edit-plan" && activeCode
        ? initialPlans.find((plan) => plan.code === activeCode) ?? null
        : null,
    [activeTab, activeModal, activeCode, initialPlans]
  );

  const contactOverrideConfig = React.useMemo(
    () => extractContactOverrideConfig(initialSettings),
    [initialSettings]
  );

  React.useEffect(() => {
    if (!planFeedback) return;
    const timer = setTimeout(() => setPlanFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [planFeedback]);

  const buildUrl = React.useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      const qs = params.toString();
      return qs ? `${pathname}?${qs}` : pathname;
    },
    [pathname, searchParams]
  );

  const handleTabChange = (nextTab: string) => {
    const resolved: SettingsTab = nextTab === "platform" ? "platform" : "plans";
    router.replace(
      buildUrl({ tab: resolved, modal: null, code: null }),
      { scroll: false }
    );
  };

  const handleOpenEditPlan = (code: PlanCode) => {
    router.push(
      buildUrl({ tab: "plans", modal: "edit-plan", code }),
      { scroll: false }
    );
  };

  const handleCloseModal = () => {
    router.replace(
      buildUrl({ modal: null, code: null }),
      { scroll: false }
    );
  };

  return (
    <div className="space-y-6">
      {planFeedback && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-action/30 bg-action/10 px-4 py-3 text-sm font-medium text-action"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{planFeedback}</span>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="plans" className="flex-1 sm:flex-initial">
            <CreditCard className="size-4 shrink-0" aria-hidden="true" />
            <span>باقات الاشتراك</span>
          </TabsTrigger>
          <TabsTrigger value="platform" className="flex-1 sm:flex-initial">
            <SlidersHorizontal className="size-4 shrink-0" aria-hidden="true" />
            <span>إعدادات المنصة</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="plans" className="mt-5">
          <SubscriptionPlansList
            plans={initialPlans}
            onEditPlan={handleOpenEditPlan}
          />
        </TabsContent>

        <TabsContent value="platform" className="mt-5 space-y-5">
          <ContactOverrideCard initialConfig={contactOverrideConfig} />
          <AppSettingsList settings={initialSettings} />
        </TabsContent>
      </Tabs>

      <EditPlanModal
        key={
          editingPlan
            ? `${editingPlan.code}-${editingPlan.name_ar}-${editingPlan.duration_days}-${editingPlan.price_egp}-${editingPlan.is_active}-${editingPlan.sort_order}`
            : "closed"
        }
        plan={editingPlan}
        isOpen={Boolean(editingPlan)}
        onClose={handleCloseModal}
        onSuccess={(message) => setPlanFeedback(message)}
      />
    </div>
  );
};
