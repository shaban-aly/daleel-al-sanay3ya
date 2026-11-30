"use client";

import { useRef, useState } from "react";
import { Card } from "@/components/ui";
import { formatArabicFullDate } from "@/lib/utils";
import { formatMetricNumber } from "../analytics";
import type {
  ActivePlanSummary,
  PlanCode,
  SubscriptionPlan,
  SubscriptionRequestItem,
  VerificationStatus,
} from "../types";
import { ReceiptUploadForm } from "./ReceiptUploadForm";
import { SubscriptionHistoryCard } from "./SubscriptionHistoryCard";
import { SubscriptionTransferCard } from "./SubscriptionTransferCard";

export interface SubscriptionPlansSectionProps {
  plans: SubscriptionPlan[];
  requests: SubscriptionRequestItem[];
  hasPendingRequest: boolean;
  technicianName: string;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  currentPlan: ActivePlanSummary;
  subscriptionEndsAt: string | null;
  daysRemaining: number | null;
  vodafoneCashNumber?: string;
  instapayHandle?: string;
  adminWhatsapp?: string;
  adminPhone?: string;
}

export function SubscriptionPlansSection({
  plans,
  requests,
  hasPendingRequest,
  technicianName,
  verificationStatus,
  isActive,
  currentPlan,
  subscriptionEndsAt,
  daysRemaining,
  vodafoneCashNumber,
  instapayHandle,
  adminWhatsapp,
  adminPhone,
}: SubscriptionPlansSectionProps) {
  const [selectedPlanCode, setSelectedPlanCode] = useState<PlanCode>(
    plans[0]?.code ?? "1m"
  );
  const radioRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedPlan =
    plans.find((p) => p.code === selectedPlanCode) ?? plans[0] ?? null;

  const baseDailyRate = plans.reduce((maxRate, plan) => {
    if (plan.duration_days <= 0) return maxRate;
    return Math.max(maxRate, plan.price_egp / plan.duration_days);
  }, 0);

  function handleRadioKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    if (plans.length === 0) return;
    let nextIndex: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % plans.length;
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + plans.length) % plans.length;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const nextPlan = plans[nextIndex];
    if (!nextPlan) return;
    setSelectedPlanCode(nextPlan.code);
    radioRefs.current[nextIndex]?.focus();
  }

  const endDateFormatted = formatArabicFullDate(subscriptionEndsAt);
  const hasRemainingDays = daysRemaining !== null && daysRemaining > 0;
  const statusBadge = hasRemainingDays
    ? { label: "سارٍ", className: "bg-action/15 text-action-text" }
    : !subscriptionEndsAt
    ? { label: "بانتظار التفعيل", className: "bg-warning/15 text-warning-text" }
    : { label: "منتهي", className: "bg-danger/15 text-danger-text" };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border bg-elevated p-4 space-y-2.5 text-start">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-muted-foreground">اشتراكك الحالي</p>
            <p className="text-base font-bold text-foreground">{currentPlan.label}</p>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusBadge.className}`}>
            {statusBadge.label}
          </span>
        </div>

        {(endDateFormatted || hasRemainingDays) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {endDateFormatted && (
              <span>
                تاريخ الانتهاء:{" "}
                <span dir="ltr" className="tabular-nums font-bold text-foreground">{endDateFormatted}</span>
              </span>
            )}
            {hasRemainingDays && (
              <span>
                المتبقي:{" "}
                <span dir="ltr" className="tabular-nums font-bold text-foreground">{daysRemaining}</span> يوم
              </span>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground leading-relaxed">
          اختر أي باقة أدناه للتجديد أو الترقية؛ تُضاف المدة الجديدة تلقائياً بعد نهاية فترتك الحالية.
        </p>
      </div>

      <Card className="p-4 md:p-5 space-y-4">
        <div className="space-y-1 text-start">
          <h2 className="text-lg font-bold text-foreground">مقارنة باقات الاشتراك</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            اختر الباقة المناسبة ثم حوّل المبلغ وارفع صورة الإيصال، أو تواصل مباشرة عبر واتساب الإدارة.
          </p>
        </div>

        <div
          id="plans-grid"
          role="radiogroup"
          aria-label="باقات تجديد الاشتراك"
          className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"
        >
          {plans.map((plan, index) => {
            const isSelected = plan.code === selectedPlan?.code;
            const isCurrentPlan = plan.code === currentPlan.planCode;
            const dailyRate = plan.duration_days > 0 ? plan.price_egp / plan.duration_days : 0;
            const monthlyEquivalent = Math.round(dailyRate * 30);
            const savingsPct =
              baseDailyRate > 0 && dailyRate > 0
                ? Math.round(((baseDailyRate - dailyRate) / baseDailyRate) * 100)
                : 0;

            return (
              <button
                key={plan.code}
                ref={(el) => { radioRefs.current[index] = el; }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedPlanCode(plan.code)}
                onKeyDown={(e) => handleRadioKeyDown(e, index)}
                className={`rounded-xl border p-4 text-start transition-colors cursor-pointer space-y-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                  isSelected
                    ? "border-accent bg-accent/10"
                    : "border-border bg-elevated hover:border-border-strong"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-foreground">{plan.name_ar}</span>
                    {isCurrentPlan && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent-text">
                        خطتك الحالية
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-card px-2.5 py-0.5 text-xs font-bold text-muted-foreground border border-border">
                    <span dir="ltr" className="tabular-nums">{plan.duration_days}</span> يوم
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span dir="ltr" className="text-2xl font-bold text-accent-text tabular-nums">
                    {formatMetricNumber(plan.price_egp)}
                  </span>
                  <span className="text-xs font-semibold text-foreground">ج.م</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                  <span className="text-muted-foreground">
                    ما يعادل{" "}
                    <span dir="ltr" className="tabular-nums font-bold text-foreground">
                      {formatMetricNumber(monthlyEquivalent)}
                    </span>{" "}
                    ج.م / شهر
                  </span>
                  {savingsPct >= 5 && (
                    <span className="rounded-full bg-action/15 px-2 py-0.5 text-xs font-bold text-action-text">
                      وفر <span dir="ltr" className="tabular-nums">{savingsPct}%</span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed text-start">
          ملاحظة: عند التجديد المبكر تُضاف مدة الباقة الجديدة تلقائياً بعد انتهاء اشتراكك الحالي دون خسارة أي يوم.
        </p>
      </Card>

      <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-5 lg:space-y-0">
        <Card className="lg:col-span-7 p-4 md:p-5 space-y-5">
          <SubscriptionTransferCard
            selectedPlan={selectedPlan}
            technicianName={technicianName}
            vodafoneCashNumber={vodafoneCashNumber}
            instapayHandle={instapayHandle}
            adminWhatsapp={adminWhatsapp}
            adminPhone={adminPhone}
          />
          <ReceiptUploadForm
            selectedPlan={selectedPlan}
            plansCount={plans.length}
            hasPendingRequest={hasPendingRequest}
            verificationStatus={verificationStatus}
            isActive={isActive}
            technicianName={technicianName}
            adminWhatsapp={adminWhatsapp}
          />
        </Card>

        <div className="lg:col-span-5">
          <SubscriptionHistoryCard requests={requests} />
        </div>
      </div>
    </div>
  );
}
