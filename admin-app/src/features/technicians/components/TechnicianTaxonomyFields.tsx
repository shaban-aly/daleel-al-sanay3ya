"use client";

import * as React from "react";
import type { Category, Area } from "@/features/taxonomy";

export interface TechnicianTaxonomyFieldsProps {
  categoryId: string;
  areaId: string;
  categories: Category[];
  areas: Area[];
  onCategoryChange: (id: string) => void;
  onAreaChange: (id: string) => void;
  disabled?: boolean;
}

export const TechnicianTaxonomyFields: React.FC<TechnicianTaxonomyFieldsProps> = ({
  categoryId,
  areaId,
  categories,
  areas,
  onCategoryChange,
  onAreaChange,
  disabled = false,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5 text-right">
        <label className="block text-sm font-semibold text-foreground select-none">
          المهنة *
        </label>
        <select
          value={categoryId}
          onChange={(e) => onCategoryChange(e.target.value)}
          disabled={disabled}
          className="min-h-12 w-full rounded-xl bg-elevated border border-border-strong px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          required
        >
          <option value="" disabled>
            اختر المهنة
          </option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5 text-right">
        <label className="block text-sm font-semibold text-foreground select-none">
          المنطقة *
        </label>
        <select
          value={areaId}
          onChange={(e) => onAreaChange(e.target.value)}
          disabled={disabled}
          className="min-h-12 w-full rounded-xl bg-elevated border border-border-strong px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          required
        >
          <option value="" disabled>
            اختر المنطقة
          </option>
          {areas.map((ar) => (
            <option key={ar.id} value={ar.id}>
              {ar.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
