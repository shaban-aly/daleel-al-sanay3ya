"use client";

import * as React from "react";
import type { TechnicianListItem } from "../types";
import {
  DEFAULT_EXPIRING_SOON_DAYS,
  getSubscriptionBadgeState,
} from "../utils";

export interface TechnicianDaysStatusProps {
  tech: TechnicianListItem;
  expiringSoonDays?: number;
}

export const TechnicianDaysStatus: React.FC<TechnicianDaysStatusProps> = ({
  tech,
  expiringSoonDays = DEFAULT_EXPIRING_SOON_DAYS,
}) => {
  const sub = getSubscriptionBadgeState(tech, expiringSoonDays);
  if (sub.status === "none") {
    return <span className="text-muted-foreground font-normal">بدون اشتراك</span>;
  }
  if (sub.status === "expired") {
    return (
      <span className="text-muted-foreground font-normal">منتهي الصلاحية</span>
    );
  }
  if (sub.status === "expiring") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold bg-warning text-on-warning">
        متبقي{" "}
        <span dir="ltr" className="tabular-nums font-mono">
          {sub.days}
        </span>{" "}
        يوم (أوشك)
      </span>
    );
  }
  return (
    <span className="text-foreground">
      متبقي{" "}
      <span dir="ltr" className="tabular-nums font-mono">
        {sub.days}
      </span>{" "}
      يوم
    </span>
  );
};
