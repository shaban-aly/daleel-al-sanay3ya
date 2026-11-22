"use client";

import * as React from "react";
import { Input } from "@/components/ui";

export interface SubscriptionDaysPickerProps {
  subscriptionDays: number;
  customDays: string;
  onSelectDays: (days: number) => void;
  onCustomDaysChange: (val: string) => void;
  disabled?: boolean;
}

export const SubscriptionDaysPicker: React.FC<SubscriptionDaysPickerProps> = ({
  subscriptionDays,
  customDays,
  onSelectDays,
  onCustomDaysChange,
  disabled = false,
}) => {
  return (
    <div className="space-y-2 text-start">
      <label
        htmlFor="custom-subscription-days"
        className="block text-sm font-semibold text-foreground select-none"
      >
        مدة تفعيل الاشتراك الأولية
      </label>
      <div className="grid grid-cols-3 gap-2">
        {[30, 60, 90].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => onSelectDays(d)}
            disabled={disabled}
            className={`min-h-11 py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              subscriptionDays === d && !customDays
                ? "bg-accent text-on-accent border-accent"
                : "bg-elevated text-muted-foreground hover:text-foreground border-border"
            }`}
          >
            <span dir="ltr" className="tabular-nums">
              {d}
            </span>{" "}
            يوماً
          </button>
        ))}
      </div>
      <div className="pt-1">
        <Input
          id="custom-subscription-days"
          type="number"
          min={0}
          max={365}
          placeholder="أو أدخل عدد الأيام يدوياً (مثال: 180)…"
          value={customDays}
          onChange={(e) => onCustomDaysChange(e.target.value)}
          disabled={disabled}
          className="text-xs min-h-10"
        />
      </div>
    </div>
  );
};
