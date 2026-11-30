"use client";

import * as React from "react";
import { MapPin, Power, Edit2 } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import { Area, TaxonomyFeedback } from "../types";
import { toggleAreaActive } from "../area-actions";
import { AreaMobileCards } from "./AreaMobileCards";
import { ConfirmTaxonomyToggleModal } from "./ConfirmTaxonomyToggleModal";

export interface AreasListProps {
  areas: Area[];
  isSearchingOrFiltered: boolean;
  onEdit: (area: Area) => void;
  onFeedback: (feedback: TaxonomyFeedback) => void;
}

export const AreasList: React.FC<AreasListProps> = ({
  areas,
  isSearchingOrFiltered,
  onEdit,
  onFeedback,
}) => {
  const [isPending, startTransition] = React.useTransition();
  const [pendingDisableArea, setPendingDisableArea] =
    React.useState<Area | null>(null);

  const executeToggle = (area: Area) => {
    startTransition(async () => {
      const res = await toggleAreaActive(area.id, area.is_active);
      setPendingDisableArea(null);
      if (res.success) {
        onFeedback({
          type: "success",
          message: area.is_active
            ? `تم تعطيل منطقة «${area.name}».`
            : `تم تفعيل منطقة «${area.name}».`,
        });
      } else {
        onFeedback({
          type: "error",
          message: res.error || "فشل تغيير حالة المنطقة.",
        });
      }
    });
  };

  const handleToggleRequest = (area: Area) => {
    const count = area.technicians_count ?? 0;
    if (area.is_active && count > 0) {
      setPendingDisableArea(area);
      return;
    }
    executeToggle(area);
  };

  if (areas.length === 0) {
    return (
      <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-12 text-center space-y-3">
        <MapPin className="size-12 mx-auto text-muted-foreground opacity-60" aria-hidden="true" />
        <h3 className="text-base font-bold text-foreground">
          لا توجد مناطق مطابقة
        </h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          {isSearchingOrFiltered
            ? "جرب تعديل خيارات البحث أو الفلترة لعرض نتائج أكثر."
            : "لم يتم تسجيل أي مناطق حتى الآن. يمكنك البدء بإضافة منطقة جديدة."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="hidden md:block bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-border bg-elevated text-muted-foreground text-xs font-bold">
                <th scope="col" className="py-3.5 px-4">اسم المنطقة</th>
                <th scope="col" className="py-3.5 px-4">
                  الرابط اللطيف (<span dir="ltr">Slug</span>)
                </th>
                <th scope="col" className="py-3.5 px-4 text-center">الصنايعية</th>
                <th scope="col" className="py-3.5 px-4 text-center">الترتيب</th>
                <th scope="col" className="py-3.5 px-4 text-center">الحالة</th>
                <th scope="col" className="py-3.5 px-4 text-end">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {areas.map((area) => {
                const techCount = area.technicians_count ?? 0;

                return (
                  <tr
                    key={area.id}
                    className="hover:bg-elevated/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="size-8 rounded-lg bg-elevated border border-border flex items-center justify-center shrink-0 text-accent">
                          <MapPin className="size-4" aria-hidden="true" />
                        </div>
                        <span className="font-bold text-foreground">
                          {area.name}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <code
                        dir="ltr"
                        className="text-xs font-mono bg-elevated border border-border px-2 py-1 rounded-md text-foreground inline-block"
                      >
                        {area.slug}
                      </code>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-elevated border border-border text-foreground">
                        <span dir="ltr" className="tabular-nums">
                          {techCount}
                        </span>
                        <span>فني</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center font-semibold text-muted-foreground">
                      <span dir="ltr" className="tabular-nums">
                        {area.sort_order}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      {area.is_active ? (
                        <Badge variant="approved">نشط</Badge>
                      ) : (
                        <Badge variant="expired">معطل</Badge>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-end">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleRequest(area)}
                          disabled={isPending}
                          aria-label={
                            area.is_active
                              ? `تعطيل منطقة ${area.name}`
                              : `تفعيل منطقة ${area.name}`
                          }
                          title={
                            area.is_active ? "تعطيل المنطقة" : "تفعيل المنطقة"
                          }
                          className={`min-h-11 min-w-11 p-2.5 inline-flex items-center justify-center rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                            area.is_active
                              ? "bg-elevated text-foreground border-border hover:bg-danger/10"
                              : "bg-action text-on-action border-transparent hover:opacity-90"
                          }`}
                        >
                          <Power
                            className={`size-4 shrink-0 ${area.is_active ? "text-danger" : ""}`}
                            aria-hidden="true"
                          />
                        </button>

                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => onEdit(area)}
                          disabled={isPending}
                          className="min-h-11 px-3.5 py-2.5 text-xs"
                          icon={<Edit2 className="size-3.5" aria-hidden="true" />}
                        >
                          تعديل
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <AreaMobileCards
        areas={areas}
        isPending={isPending}
        onToggle={handleToggleRequest}
        onEdit={onEdit}
      />

      <ConfirmTaxonomyToggleModal
        isOpen={Boolean(pendingDisableArea)}
        onClose={() => !isPending && setPendingDisableArea(null)}
        onConfirm={() => pendingDisableArea && executeToggle(pendingDisableArea)}
        isPending={isPending}
        kind="area"
        itemName={pendingDisableArea?.name ?? ""}
        techniciansCount={pendingDisableArea?.technicians_count ?? 0}
      />
    </div>
  );
};
