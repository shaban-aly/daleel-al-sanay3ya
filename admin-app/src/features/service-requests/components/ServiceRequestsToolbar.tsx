"use client";

import * as React from "react";
import {
  Search,
  Inbox,
  Sparkles,
  Clock,
  CheckCheck,
  XCircle,
} from "lucide-react";
import { Input, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import type { ServiceRequestTabType } from "../types";

const TAB_CONFIG: {
  id: ServiceRequestTabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "الكل", icon: Inbox },
  { id: "new", label: "جديد", icon: Sparkles },
  { id: "in_progress", label: "قيد المتابعة", icon: Clock },
  { id: "completed", label: "مكتمل", icon: CheckCheck },
  { id: "cancelled", label: "ملغي", icon: XCircle },
];

export interface ServiceRequestsToolbarProps {
  activeTab: ServiceRequestTabType;
  onTabChange: (tab: ServiceRequestTabType) => void;
  counts: Record<ServiceRequestTabType, number>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export const ServiceRequestsToolbar: React.FC<ServiceRequestsToolbarProps> = ({
  activeTab,
  onTabChange,
  counts,
  searchQuery,
  onSearchChange,
}) => {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <Tabs
        value={activeTab}
        onValueChange={(val) => onTabChange(val as ServiceRequestTabType)}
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
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    isActive
                      ? "bg-on-accent/20 text-on-accent"
                      : "bg-card text-foreground border border-border"
                  }`}
                >
                  <span dir="ltr" className="tabular-nums">
                    {counts[tab.id]}
                  </span>
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      <div className="w-full lg:w-80">
        <Input
          icon={<Search className="size-4" />}
          aria-label="البحث في طلبات الفنيين"
          placeholder="بحث بالكود أو الاسم أو الهاتف أو التخصص…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="text-base md:text-xs min-h-11"
        />
      </div>
    </div>
  );
};
