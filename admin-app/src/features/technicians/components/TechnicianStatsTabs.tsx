"use client";

import * as React from "react";
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import type { VerificationStatus } from "../types";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui";

export type TabType = "all" | VerificationStatus | "expiring";

export interface TechnicianStatsTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
    expiring: number;
  };
}

export const TechnicianStatsTabs: React.FC<TechnicianStatsTabsProps> = ({
  activeTab,
  onTabChange,
  counts,
}) => {
  const tabs: {
    id: TabType;
    label: string;
    count: number;
    icon: React.ReactNode;
  }[] = [
    {
      id: "all",
      label: "الكل",
      count: counts.all,
      icon: <Users className="size-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "pending",
      label: "قيد المراجعة",
      count: counts.pending,
      icon: <Clock className="size-4 shrink-0 text-warning" aria-hidden="true" />,
    },
    {
      id: "approved",
      label: "المعتمدون",
      count: counts.approved,
      icon: (
        <CheckCircle2 className="size-4 shrink-0 text-action" aria-hidden="true" />
      ),
    },
    {
      id: "expiring",
      label: "قارب على الانتهاء",
      count: counts.expiring,
      icon: (
        <AlertTriangle
          className="size-4 shrink-0 text-warning"
          aria-hidden="true"
        />
      ),
    },
    {
      id: "rejected",
      label: "المرفوضون",
      count: counts.rejected,
      icon: <XCircle className="size-4 shrink-0 text-danger" aria-hidden="true" />,
    },
  ];

  return (
    <Tabs value={activeTab} onValueChange={(val) => onTabChange(val as TabType)}>
      <TabsList className="overflow-x-auto max-w-full justify-start">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="flex items-center gap-2 text-xs font-bold"
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span
                dir="ltr"
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                  isActive
                    ? "bg-on-accent/20 text-on-accent"
                    : "bg-card text-muted-foreground border border-border"
                }`}
              >
                {tab.count}
              </span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
};
