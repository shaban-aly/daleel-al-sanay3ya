"use client";

import * as React from "react";
import {
  Search,
  Receipt,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Input, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import type { SubscriptionTabType } from "../types";

const TAB_CONFIG: {
  id: SubscriptionTabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "الكل", icon: Receipt },
  { id: "pending", label: "قيد المراجعة", icon: Clock },
  { id: "approved", label: "المقبولة", icon: CheckCircle2 },
  { id: "rejected", label: "المرفوضة", icon: XCircle },
];

export interface SubscriptionsToolbarProps {
  activeTab: SubscriptionTabType;
  onTabChange: (tab: SubscriptionTabType) => void;
  counts: Record<SubscriptionTabType, number>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const SubscriptionsToolbar: React.FC<SubscriptionsToolbarProps> = ({
  activeTab,
  onTabChange,
  counts,
  searchQuery,
  onSearchChange,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <Tabs
        value={activeTab}
        onValueChange={(val) => onTabChange(val as SubscriptionTabType)}
      >
        <TabsList className="overflow-x-auto max-w-full justify-start">
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="flex items-center gap-2 text-xs font-bold"
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
                <span
                  dir="ltr"
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                    isActive
                      ? "bg-on-accent/20 text-on-accent"
                      : "bg-elevated text-foreground"
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      <div className="w-full md:w-72">
        <Input
          icon={<Search className="size-4" />}
          aria-label="البحث في طلبات الاشتراكات"
          placeholder="بحث بالاسم أو الهاتف أو المهنة…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="text-base md:text-sm min-h-11"
        />
      </div>
    </div>
  );
};
