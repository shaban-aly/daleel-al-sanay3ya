"use client";

import * as React from "react";
import { Users, Clock, CheckCircle2, XCircle } from "lucide-react";
import type { VerificationStatus } from "../queries";

export type TabType = "all" | VerificationStatus;

export interface TechnicianStatsTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
  };
}

export const TechnicianStatsTabs: React.FC<TechnicianStatsTabsProps> = ({
  activeTab,
  onTabChange,
  counts,
}) => {
  const tabs: { id: TabType; label: string; count: number; icon: React.ReactNode }[] = [
    {
      id: "all",
      label: "الكل",
      count: counts.all,
      icon: <Users className="size-4 shrink-0" />,
    },
    {
      id: "pending",
      label: "قيد المراجعة",
      count: counts.pending,
      icon: <Clock className="size-4 shrink-0 text-warning" />,
    },
    {
      id: "approved",
      label: "الموثقون",
      count: counts.approved,
      icon: <CheckCircle2 className="size-4 shrink-0 text-action" />,
    },
    {
      id: "rejected",
      label: "المرفوضون",
      count: counts.rejected,
      icon: <XCircle className="size-4 shrink-0 text-danger" />,
    },
  ];

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              isActive
                ? "bg-accent text-on-accent shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-elevated"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                isActive
                  ? "bg-on-accent/20 text-on-accent"
                  : "bg-elevated text-muted-foreground border border-border"
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
