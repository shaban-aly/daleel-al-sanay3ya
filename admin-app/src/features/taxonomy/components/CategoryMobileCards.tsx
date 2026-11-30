"use client";

import * as React from "react";
import { Power, Edit2 } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import { Category, getCategoryIconComponent } from "../types";

export interface CategoryMobileCardsProps {
  categories: Category[];
  isPending: boolean;
  onToggle: (category: Category) => void;
  onEdit: (category: Category) => void;
}

export const CategoryMobileCards: React.FC<CategoryMobileCardsProps> = ({
  categories,
  isPending,
  onToggle,
  onEdit,
}) => {
  return (
    <div className="grid grid-cols-1 gap-3 md:hidden">
      {categories.map((cat) => {
        const IconComp = getCategoryIconComponent(cat.icon);
        const catColorIndex = (((cat.sort_order % 12) + 12) % 12) + 1;

        return (
          <div
            key={cat.id}
            className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="size-10 rounded-xl bg-elevated text-foreground border-2 flex items-center justify-center shrink-0 shadow-xs"
                  style={{ borderColor: `var(--cat-${catColorIndex})` }}
                >
                  <IconComp className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold text-foreground truncate">{cat.name}</p>
                  {cat.technician_title && (
                    <p className="text-xs text-muted-foreground font-medium truncate">
                      {cat.technician_title}
                    </p>
                  )}
                </div>
              </div>

              {cat.is_active ? (
                <Badge variant="approved">نشط</Badge>
              ) : (
                <Badge variant="expired">معطل</Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-elevated px-3 py-2 rounded-xl border border-border">
              <div className="flex items-center gap-1.5 min-w-0 max-w-full">
                <span className="text-muted-foreground shrink-0">المعرّف:</span>
                <code
                  dir="ltr"
                  className="font-mono bg-card border border-border px-2 py-0.5 rounded-md text-foreground truncate"
                >
                  {cat.slug}
                </code>
              </div>

              <div className="flex items-center gap-3 text-muted-foreground font-semibold shrink-0">
                <span>
                  <span dir="ltr" className="tabular-nums text-foreground font-bold">
                    {cat.technicians_count ?? 0}
                  </span>{" "}
                  فني
                </span>
                <div className="flex items-center gap-1">
                  <span>الترتيب:</span>
                  <span dir="ltr" className="tabular-nums text-foreground font-bold">
                    {cat.sort_order}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onToggle(cat)}
                disabled={isPending}
                aria-label={
                  cat.is_active
                    ? `تعطيل مهنة ${cat.name}`
                    : `تفعيل مهنة ${cat.name}`
                }
                title={cat.is_active ? "تعطيل المهنة" : "تفعيل المهنة"}
                className={`min-h-11 min-w-11 px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                  cat.is_active
                    ? "bg-elevated text-foreground border-border hover:bg-danger/10"
                    : "bg-action text-on-action border-transparent hover:opacity-90"
                }`}
              >
                <Power
                  className={`size-4 shrink-0 ${cat.is_active ? "text-danger" : ""}`}
                  aria-hidden="true"
                />
                <span>{cat.is_active ? "تعطيل" : "تفعيل"}</span>
              </button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => onEdit(cat)}
                disabled={isPending}
                className="min-h-11 flex-1 px-3.5 py-2.5 text-xs"
                icon={<Edit2 className="size-3.5" aria-hidden="true" />}
              >
                تعديل
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
