"use client";

import * as React from "react";
import { PackageCheck, AlertTriangle } from "lucide-react";
import {
  getSubscriptionPlanLabel,
  SUBSCRIPTION_OVERRIDE_OPTIONS,
} from "../utils";

export interface ReceiptPlanSummaryProps {
  planCode: string | null;
  requestedDays: number | null;
  expectedAmountEgp: number | null;
  isPending: boolean;
  selectedDays: number | null;
  onSelectDays: (days: number | null) => void;
  disabled?: boolean;
}

export const ReceiptPlanSummary: React.FC<ReceiptPlanSummaryProps> = ({
  planCode,
  requestedDays,
  expectedAmountEgp,
  isPending,
  selectedDays,
  onSelectDays,
  disabled = false,
}) => {
  const effectiveDefaultDays = requestedDays ?? 30;
  const isOverriding =
    selectedDays !== null && selectedDays !== requestedDays;
  const planTitle = getSubscriptionPlanLabel(planCode, requestedDays);

  return (
    <div className="bg-elevated border border-border-strong rounded-xl p-3.5 space-y-3 text-xs">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <PackageCheck className="size-4 text-accent shrink-0" aria-hidden="true" />
          <span className="font-bold text-foreground">{planTitle}</span>
          {planCode && (
            <span
              dir="ltr"
              className="px-2 py-0.5 rounded-full bg-card border border-border text-[11px] font-mono text-muted-foreground"
            >
              {planCode}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-muted-foreground">
            المدة المطلوبة:{" "}
            <strong dir="ltr" className="text-foreground tabular-nums font-mono">
              {effectiveDefaultDays}
            </strong>{" "}
            يوم
          </span>
          {expectedAmountEgp !== null && (
            <span className="text-muted-foreground">
              المبلغ المتوقع:{" "}
              <strong dir="ltr" className="font-bold text-foreground tabular-nums font-mono">
                {expectedAmountEgp.toLocaleString("en-US")}
              </strong>{" "}
              <span className="font-bold text-foreground">ج.م</span>
            </span>
          )}
        </div>
      </div>

      {isPending && (
        <div className="pt-2.5 border-t border-border space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-semibold text-muted-foreground">
              تعديل مدة التمديد يدوياً (اختياري):
            </span>
            {selectedDays !== null && (
              <button
                type="button"
                onClick={() => onSelectDays(null)}
                disabled={disabled}
                className="text-[11px] font-bold text-accent hover:underline cursor-pointer"
              >
                {requestedDays !== null ? (
                  <>
                    إعادة للباقة المطلوبة (
                    <span dir="ltr" className="tabular-nums">
                      {effectiveDefaultDays}
                    </span>{" "}
                    يوم)
                  </>
                ) : (
                  <>
                    إعادة للافتراضي (
                    <span dir="ltr" className="tabular-nums">
                      30
                    </span>{" "}
                    يوم)
                  </>
                )}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SUBSCRIPTION_OVERRIDE_OPTIONS.map((opt) => {
              const isSelected = selectedDays === opt.days;
              const isRequestedDefault =
                selectedDays === null && requestedDays === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onSelectDays(isSelected ? null : opt.days)
                  }
                  className={`min-h-10 py-1.5 px-2.5 rounded-lg border text-center font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isSelected
                      ? "bg-accent text-on-accent border-accent"
                      : isRequestedDefault
                      ? "bg-action/15 text-foreground border-action hover:bg-action/25"
                      : "bg-card text-foreground border-border hover:bg-popover"
                  }`}
                >
                  {opt.label} (
                  <span dir="ltr" className="tabular-nums font-mono">
                    {opt.days}
                  </span>
                  )
                </button>
              );
            })}
          </div>

          {isOverriding && (
            <div className="flex items-center gap-2 rounded-lg bg-warning/15 border border-warning/30 p-2 text-foreground">
              <AlertTriangle
                className="size-4 text-warning shrink-0"
                aria-hidden="true"
              />
              <span>
                {requestedDays === null
                  ? "تم تحديد مدة مخصصة لطلب بدون مدة مسجلة — كتابة ملاحظة الإدارة إلزامية قبل الاعتماد."
                  : "تم اختيار مدة مختلفة عن الباقة المطلوبة — كتابة ملاحظة الإدارة إلزامية قبل الاعتماد."}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
