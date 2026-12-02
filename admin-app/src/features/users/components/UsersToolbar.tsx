"use client";

import * as React from "react";
import {
  Search,
  Users,
  CheckCircle2,
  Ban,
  Clock,
  Trash2,
  Shield,
  UserCog,
} from "lucide-react";
import {
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui";
import type {
  ClientProviderFilter,
  ClientUserFilter,
  ClientUsersStats,
} from "../types";

const TAB_CONFIG: {
  id: ClientUserFilter;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "الكل", icon: Users },
  { id: "active", label: "نشط", icon: CheckCircle2 },
  { id: "banned", label: "محظور", icon: Ban },
  { id: "incomplete", label: "غير مكتمل", icon: Clock },
  { id: "deleted", label: "محذوف", icon: Trash2 },
  { id: "auth_pending", label: "بانتظار الإكمال", icon: UserCog },
];

export interface UsersToolbarProps {
  activeStatus: ClientUserFilter;
  onStatusChange: (status: ClientUserFilter) => void;
  stats: ClientUsersStats;
  providerFilter: ClientProviderFilter;
  onProviderChange: (provider: ClientProviderFilter) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export const UsersToolbar: React.FC<UsersToolbarProps> = ({
  activeStatus,
  onStatusChange,
  stats,
  providerFilter,
  onProviderChange,
  searchQuery,
  onSearchChange,
}) => {
  const counts: Record<ClientUserFilter, number> = {
    all: stats.total,
    active: stats.active,
    banned: stats.banned,
    incomplete: stats.incomplete,
    deleted: stats.deleted,
    auth_pending: stats.authPending,
  };

  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
      <Tabs
        value={activeStatus}
        onValueChange={(val) => onStatusChange(val as ClientUserFilter)}
      >
        <TabsList className="overflow-x-auto max-w-full justify-start">
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeStatus === tab.id;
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

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {activeStatus !== "auth_pending" && (
          <div className="w-full sm:w-48">
            <Select
              value={providerFilter}
              onValueChange={(val) =>
                onProviderChange(val as ClientProviderFilter)
              }
            >
              <SelectTrigger
                aria-label="تصفية حسب مزود الدخول"
                className="min-h-11 text-xs"
              >
                <div className="flex items-center gap-1.5">
                  <Shield
                    className="size-3.5 text-accent shrink-0"
                    aria-hidden="true"
                  />
                  <SelectValue placeholder="كل المزودين" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل طرق الدخول</SelectItem>
                <SelectItem value="email">البريد الإلكتروني</SelectItem>
                <SelectItem value="google">
                  <span dir="ltr">Google</span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="w-full sm:w-72">
          <Input
            icon={<Search className="size-4" />}
            aria-label="البحث في العملاء"
            placeholder="بحث بالاسم أو البريد أو الهاتف…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="text-base md:text-xs min-h-11"
          />
        </div>
      </div>
    </div>
  );
};
