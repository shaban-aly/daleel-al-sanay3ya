"use client";

import * as React from "react";
import { MapPin, Power, Edit2 } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import { Area } from "../types";

export interface AreaMobileCardsProps {
  areas: Area[];
  isPending: boolean;
  onToggle: (area: Area) => void;
  onEdit: (area: Area) => void;
}

export const AreaMobileCards: React.FC<AreaMobileCardsProps> = ({
  areas,
  isPending,
  onToggle,
  onEdit,
}) => {
  return (
    <div className="grid grid-cols-1 gap-3 md:hidden">
      {areas.map((area) => (
        <div
          key={area.id}
          className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-9 rounded-lg bg-elevated border border-border flex items-center justify-center shrink-0 text-accent">
                <MapPin className="size-4" aria-hidden="true" />
              </div>
              <span className="font-bold text-foreground truncate">
                {area.name}
              </span>
            </div>

            {area.is_active ? (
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
                {area.slug}
              </code>
            </div>

            <div className="flex items-center gap-3 text-muted-foreground font-semibold shrink-0">
              <span>
                <span dir="ltr" className="tabular-nums text-foreground font-bold">
                  {area.technicians_count ?? 0}
                </span>{" "}
                فني
              </span>
              <div className="flex items-center gap-1">
                <span>الترتيب:</span>
                <span dir="ltr" className="tabular-nums text-foreground font-bold">
                  {area.sort_order}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onToggle(area)}
              disabled={isPending}
              aria-label={
                area.is_active
                  ? `تعطيل منطقة ${area.name}`
                  : `تفعيل منطقة ${area.name}`
              }
              title={area.is_active ? "تعطيل المنطقة" : "تفعيل المنطقة"}
              className={`min-h-11 min-w-11 px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                area.is_active
                  ? "bg-elevated text-foreground border-border hover:bg-danger/10"
                  : "bg-action text-on-action border-transparent hover:opacity-90"
              }`}
            >
              <Power
                className={`size-4 shrink-0 ${area.is_active ? "text-danger" : ""}`}
                aria-hidden="true"
              />
              <span>{area.is_active ? "تعطيل" : "تفعيل"}</span>
            </button>

            <Button
              type="button"
              variant="secondary"
              onClick={() => onEdit(area)}
              disabled={isPending}
              className="min-h-11 flex-1 px-3.5 py-2.5 text-xs"
              icon={<Edit2 className="size-3.5" aria-hidden="true" />}
            >
              تعديل
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};
