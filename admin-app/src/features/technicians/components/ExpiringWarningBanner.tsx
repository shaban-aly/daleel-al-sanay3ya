"use client";

import * as React from "react";
import { AlertTriangle, MessageSquareWarning } from "lucide-react";

import { DEFAULT_EXPIRING_SOON_DAYS } from "../utils";

export interface ExpiringWarningBannerProps {
  expiringCount: number;
  remindedTodayCount: number;
  expiringSoonDays?: number;
}

export const ExpiringWarningBanner: React.FC<ExpiringWarningBannerProps> = ({
  expiringCount,
  remindedTodayCount,
  expiringSoonDays = DEFAULT_EXPIRING_SOON_DAYS,
}) => {
  const isNearDailyCap = remindedTodayCount >= 5;

  return (
    <div
      role="status"
      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
        isNearDailyCap
          ? "bg-danger/10 border-danger/40 text-foreground"
          : "bg-warning/15 border-warning/40 text-foreground"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${
            isNearDailyCap
              ? "bg-danger text-on-danger"
              : "bg-warning text-on-warning"
          }`}
        >
          {isNearDailyCap ? (
            <AlertTriangle className="size-4" aria-hidden="true" />
          ) : (
            <MessageSquareWarning className="size-4" aria-hidden="true" />
          )}
        </div>
        <div className="space-y-1">
          <p className="font-bold text-sm text-foreground">
            تنبيه الحد اليومي لرسائل واتساب الشخصية
          </p>
          <p className="text-muted-foreground leading-relaxed">
            لتفادي تقييد رقم واتساب الإدارة، يُوصى بعدم إرسال أكثر من{" "}
            <strong dir="ltr" className="tabular-nums text-foreground">
              5
            </strong>{" "}
            رسائل تذكير متشابهة يومياً. يوجد حالياً{" "}
            <strong dir="ltr" className="tabular-nums text-foreground">
              {expiringCount}
            </strong>{" "}
            صنايعي ينتهي اشتراكهم خلال{" "}
            <span dir="ltr" className="tabular-nums">
              {expiringSoonDays}
            </span>{" "}
            أيام أو أقل.
          </p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg px-3 py-2 shrink-0 flex items-center gap-2 self-start sm:self-center">
        <span className="text-muted-foreground font-semibold">
          تذكيرات اليوم:
        </span>
        <span
          dir="ltr"
          className="font-mono tabular-nums text-sm font-extrabold text-foreground"
        >
          {remindedTodayCount} / 5
        </span>
      </div>
    </div>
  );
};
