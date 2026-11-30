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

const PRESET_DAYS: ReadonlyArray<{ days: number; label: string }> = [
  { days: 30, label: "شهر" },
  { days: 90, label: "3 أشهر" },
  { days: 180, label: "6 أشهر" },
  { days: 365, label: "سنة" },
];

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
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {PRESET_DAYS.map((preset) => (
          <button
            key={preset.days}
            type="button"
            onClick={() => onSelectDays(preset.days)}
            disabled={disabled}
            className={`min-h-11 py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              subscriptionDays === preset.days && !customDays
                ? "bg-accent text-on-accent border-accent"
                : "bg-elevated text-muted-foreground hover:text-foreground border-border"
            }`}
          >
            {preset.label} (
            <span dir="ltr" className="tabular-nums font-mono">
              {preset.days}
            </span>
            )
          </button>
        ))}
      </div>
      <div className="pt-1">
        <Input
          id="custom-subscription-days"
          type="number"
          dir="ltr"
          min={0}
          max={365}
          placeholder="أو أدخل عدد الأيام يدوياً (مثال: 180)…"
          value={customDays}
          onChange={(e) => onCustomDaysChange(e.target.value)}
          disabled={disabled}
          className="text-base md:text-xs min-h-11"
        />
      </div>
    </div>
  );
};
