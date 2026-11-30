"use client";

import * as React from "react";
import { RotateCcw, Search, UserPlus, X } from "lucide-react";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import type { Area, Category } from "@/features/taxonomy";
import type { SubscriptionStatusFilter } from "../types";
import {
  TechnicianStatsTabs,
  type TabType,
  type TechnicianStatsTabsProps,
} from "./TechnicianStatsTabs";

const SUBSCRIPTION_FILTER_LABELS: Record<
  Exclude<SubscriptionStatusFilter, "all">,
  string
> = {
  active: "اشتراك سارٍ",
  expiring: "قارب على الانتهاء",
  expired: "منتهي الاشتراك",
  none: "بدون اشتراك",
};

export interface TechniciansToolbarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  counts: TechnicianStatsTabsProps["counts"];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  categoryFilter: string;
  onCategoryChange: (value: string) => void;
  areaFilter: string;
  onAreaChange: (value: string) => void;
  subFilter: SubscriptionStatusFilter;
  onSubChange: (value: SubscriptionStatusFilter) => void;
  filterCategories: Category[];
  filterAreas: Area[];
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onOpenAddModal: () => void;
  filteredCount: number;
  totalCount: number;
}

const formatTaxonomyLabel = (item: { name: string; is_active: boolean }) =>
  item.is_active ? item.name : `${item.name} (معطّلة)`;

export const TechniciansToolbar: React.FC<TechniciansToolbarProps> = ({
  activeTab,
  onTabChange,
  counts,
  searchQuery,
  onSearchChange,
  onClearSearch,
  categoryFilter,
  onCategoryChange,
  areaFilter,
  onAreaChange,
  subFilter,
  onSubChange,
  filterCategories,
  filterAreas,
  hasActiveFilters,
  onClearFilters,
  onOpenAddModal,
  filteredCount,
  totalCount,
}) => {
  const selectedCategory =
    categoryFilter !== "all" ? filterCategories.find((c) => c.id === categoryFilter) : null;
  const selectedArea =
    areaFilter !== "all" ? filterAreas.find((a) => a.id === areaFilter) : null;
  const trimmedSearch = searchQuery.trim();

  const activeChips = [
    selectedCategory && {
      key: "category",
      label: `المهنة: ${formatTaxonomyLabel(selectedCategory)}`,
      ariaLabel: `إزالة تصفية المهنة ${selectedCategory.name}`,
      onRemove: () => onCategoryChange("all"),
    },
    selectedArea && {
      key: "area",
      label: `المنطقة: ${formatTaxonomyLabel(selectedArea)}`,
      ariaLabel: `إزالة تصفية المنطقة ${selectedArea.name}`,
      onRemove: () => onAreaChange("all"),
    },
    subFilter !== "all" && {
      key: "sub",
      label: `الحالة: ${SUBSCRIPTION_FILTER_LABELS[subFilter]}`,
      ariaLabel: "إزالة تصفية حالة الاشتراك",
      onRemove: () => onSubChange("all"),
    },
    trimmedSearch !== "" && {
      key: "search",
      label: `بحث: ${trimmedSearch}`,
      ariaLabel: "إزالة نص البحث",
      onRemove: onClearSearch,
    },
  ].filter(Boolean) as { key: string; label: string; ariaLabel: string; onRemove: () => void }[];

  return (
    <div className="bg-card border border-border rounded-xl p-3 shadow-xs space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <TechnicianStatsTabs
          activeTab={activeTab}
          onTabChange={onTabChange}
          counts={counts}
        />

        <Button
          type="button"
          variant="primary"
          onClick={onOpenAddModal}
          icon={<UserPlus className="size-4 shrink-0" aria-hidden="true" />}
          className="min-h-11 text-xs px-4 whitespace-nowrap w-full sm:w-auto shrink-0"
        >
          إضافة صنايعي
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-3 border-t border-border">
        <div className="sm:col-span-2 lg:col-span-4">
          <Input
            icon={<Search className="size-4" />}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="بحث بالاسم، الهاتف، المهنة…"
            aria-label="البحث في قائمة الصنايعية"
            className="text-base md:text-xs min-h-11"
          />
        </div>

        <div className="lg:col-span-2">
          <Select value={categoryFilter} onValueChange={onCategoryChange}>
            <SelectTrigger className="min-h-11 text-xs" aria-label="تصفية حسب المهنة">
              <SelectValue placeholder="كل المهن" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل المهن</SelectItem>
              {filterCategories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {formatTaxonomyLabel(cat)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="lg:col-span-2">
          <Select value={areaFilter} onValueChange={onAreaChange}>
            <SelectTrigger className="min-h-11 text-xs" aria-label="تصفية حسب المنطقة">
              <SelectValue placeholder="كل المناطق" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل المناطق</SelectItem>
              {filterAreas.map((area) => (
                <SelectItem key={area.id} value={area.id}>
                  {formatTaxonomyLabel(area)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="lg:col-span-2">
          <Select
            value={subFilter}
            onValueChange={(val) => onSubChange(val as SubscriptionStatusFilter)}
          >
            <SelectTrigger className="min-h-11 text-xs" aria-label="تصفية حسب حالة الاشتراك">
              <SelectValue placeholder="كل حالات الاشتراك" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل حالات الاشتراك</SelectItem>
              <SelectItem value="active">اشتراك سارٍ</SelectItem>
              <SelectItem value="expiring">قارب على الانتهاء</SelectItem>
              <SelectItem value="expired">منتهي الاشتراك</SelectItem>
              <SelectItem value="none">بدون اشتراك</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="sm:col-span-1 lg:col-span-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClearFilters}
            disabled={!hasActiveFilters}
            icon={<RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />}
            className="min-h-11 w-full text-xs px-3 whitespace-nowrap"
          >
            مسح الفلاتر
          </Button>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border text-xs">
          <p className="text-muted-foreground">
            عرض{" "}
            <span dir="ltr" className="font-mono tabular-nums font-bold text-foreground">
              {filteredCount}
            </span>{" "}
            من أصل{" "}
            <span dir="ltr" className="font-mono tabular-nums font-bold text-foreground">
              {totalCount}
            </span>
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                aria-label={chip.ariaLabel}
                className="min-h-11 inline-flex items-center gap-1.5 rounded-lg bg-elevated border border-border-strong px-3 py-1.5 text-xs font-medium text-foreground hover:border-accent hover:text-accent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>{chip.label}</span>
                <X className="size-3.5 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
