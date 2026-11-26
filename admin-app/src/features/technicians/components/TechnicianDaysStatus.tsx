"use client";

import * as React from "react";
import type { TechnicianListItem } from "../types";
import { getSubscriptionBadgeState } from "../utils";

export interface TechnicianDaysStatusProps {
  tech: TechnicianListItem;
}

export const TechnicianDaysStatus: React.FC<TechnicianDaysStatusProps> = ({
  tech,
}) => {
  const sub = getSubscriptionBadgeState(tech);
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
      <span className="text-warning font-bold">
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
