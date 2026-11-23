"use client";

import * as React from "react";
import type { Category, Area } from "@/features/taxonomy";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";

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
      <div className="text-start">
        <Select
          value={categoryId || undefined}
          onValueChange={onCategoryChange}
          disabled={disabled}
        >
          <SelectTrigger id="tech-category-select" label="المهنة *">
            <SelectValue placeholder="اختر المهنة" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="text-start">
        <Select
          value={areaId || undefined}
          onValueChange={onAreaChange}
          disabled={disabled}
        >
          <SelectTrigger id="tech-area-select" label="المنطقة *">
            <SelectValue placeholder="اختر المنطقة" />
          </SelectTrigger>
          <SelectContent>
            {areas.map((ar) => (
              <SelectItem key={ar.id} value={ar.id}>
                {ar.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};
