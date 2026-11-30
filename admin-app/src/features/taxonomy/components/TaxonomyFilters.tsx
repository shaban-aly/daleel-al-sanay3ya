"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui";

export interface TaxonomyFiltersProps {
  activeTab: "categories" | "areas";
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: "all" | "active" | "inactive";
  onStatusFilterChange: (status: "all" | "active" | "inactive") => void;
}

export const TaxonomyFilters: React.FC<TaxonomyFiltersProps> = ({
  activeTab,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}) => {
  return (
    <div className="bg-card border border-border rounded-[var(--radius-card)] p-4 shadow-[var(--card-shadow)] flex flex-col sm:flex-row items-center gap-3">
      <div className="w-full sm:flex-1">
        <Input
          icon={<Search className="size-4" aria-hidden="true" />}
          type="text"
          aria-label="البحث في التصنيفات"
          placeholder={
            activeTab === "categories"
              ? "ابحث باسم المهنة أو المعرّف (Slug)…"
              : "ابحث باسم المنطقة أو المعرّف (Slug)…"
          }
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="text-base md:text-sm min-h-11"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => onStatusFilterChange("all")}
          className={`min-h-11 whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
            statusFilter === "all"
              ? "bg-accent text-on-accent border-accent"
              : "bg-elevated text-muted-foreground border-border hover:bg-popover"
          }`}
        >
          الكل
        </button>
        <button
          type="button"
          onClick={() => onStatusFilterChange("active")}
          className={`min-h-11 whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
            statusFilter === "active"
              ? "bg-action text-on-action border-action"
              : "bg-elevated text-muted-foreground border-border hover:bg-popover"
          }`}
        >
          النشط فقط
        </button>
        <button
          type="button"
          onClick={() => onStatusFilterChange("inactive")}
          className={`min-h-11 whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
            statusFilter === "inactive"
              ? "bg-warning text-on-warning border-warning"
              : "bg-elevated text-muted-foreground border-border hover:bg-popover"
          }`}
        >
          المعطل فقط
        </button>
      </div>
    </div>
  );
};
