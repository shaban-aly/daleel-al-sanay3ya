"use client";

import * as React from "react";
import { Layers, Power, Edit2 } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import {
  Category,
  TaxonomyFeedback,
  getCategoryIconComponent,
} from "../types";
import { toggleCategoryActive } from "../actions";
import { CategoryMobileCards } from "./CategoryMobileCards";
import { ConfirmTaxonomyToggleModal } from "./ConfirmTaxonomyToggleModal";

export interface CategoriesListProps {
  categories: Category[];
  isSearchingOrFiltered: boolean;
  onEdit: (category: Category) => void;
  onFeedback: (feedback: TaxonomyFeedback) => void;
}

export const CategoriesList: React.FC<CategoriesListProps> = ({
  categories,
  isSearchingOrFiltered,
  onEdit,
  onFeedback,
}) => {
  const [isPending, startTransition] = React.useTransition();
  const [pendingDisableCat, setPendingDisableCat] =
    React.useState<Category | null>(null);

  const executeToggle = (cat: Category) => {
    startTransition(async () => {
      const res = await toggleCategoryActive(cat.id, cat.is_active);
      setPendingDisableCat(null);
      if (res.success) {
        onFeedback({
          type: "success",
          message: cat.is_active
            ? `تم تعطيل مهنة «${cat.name}».`
            : `تم تفعيل مهنة «${cat.name}».`,
        });
      } else {
        onFeedback({
          type: "error",
          message: res.error || "فشل تغيير حالة المهنة.",
        });
      }
    });
  };

  const handleToggleRequest = (cat: Category) => {
    const count = cat.technicians_count ?? 0;
    if (cat.is_active && count > 0) {
      setPendingDisableCat(cat);
      return;
    }
    executeToggle(cat);
  };

  if (categories.length === 0) {
    return (
      <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-12 text-center space-y-3">
        <Layers className="size-12 mx-auto text-muted-foreground opacity-60" aria-hidden="true" />
        <h3 className="text-base font-bold text-foreground">
          لا توجد مهن مطابقة
        </h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          {isSearchingOrFiltered
            ? "جرب تعديل خيارات البحث أو الفلترة لعرض نتائج أكثر."
            : "لم يتم تسجيل أي مهن حتى الآن. يمكنك البدء بإضافة مهنة جديدة."}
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
                <th scope="col" className="py-3.5 px-4">المهنة</th>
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
              {categories.map((cat) => {
                const IconComp = getCategoryIconComponent(cat.icon);
                const catColorIndex = (((cat.sort_order % 12) + 12) % 12) + 1;
                const techCount = cat.technicians_count ?? 0;

                return (
                  <tr
                    key={cat.id}
                    className="hover:bg-elevated/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="size-9 rounded-xl bg-elevated text-foreground border-2 flex items-center justify-center shrink-0 shadow-xs"
                          style={{
                            borderColor: `var(--cat-${catColorIndex})`,
                          }}
                        >
                          <IconComp className="size-4" aria-hidden="true" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="font-bold text-foreground">{cat.name}</p>
                          {cat.technician_title && (
                            <p className="text-xs text-muted-foreground font-medium">
                              {cat.technician_title}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            رمز الأيقونة:{" "}
                            {cat.icon ? (
                              <span dir="ltr">{cat.icon}</span>
                            ) : (
                              "تلقائي"
                            )}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <code
                        dir="ltr"
                        className="text-xs font-mono bg-elevated border border-border px-2 py-1 rounded-md text-foreground inline-block"
                      >
                        {cat.slug}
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
                        {cat.sort_order}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      {cat.is_active ? (
                        <Badge variant="approved">نشط</Badge>
                      ) : (
                        <Badge variant="expired">معطل</Badge>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-end">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleRequest(cat)}
                          disabled={isPending}
                          aria-label={
                            cat.is_active
                              ? `تعطيل مهنة ${cat.name}`
                              : `تفعيل مهنة ${cat.name}`
                          }
                          title={cat.is_active ? "تعطيل المهنة" : "تفعيل المهنة"}
                          className={`min-h-11 min-w-11 p-2.5 inline-flex items-center justify-center rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                            cat.is_active
                              ? "bg-elevated text-foreground border-border hover:bg-danger/10"
                              : "bg-action text-on-action border-transparent hover:opacity-90"
                          }`}
                        >
                          <Power
                            className={`size-4 shrink-0 ${cat.is_active ? "text-danger" : ""}`}
                            aria-hidden="true"
                          />
                        </button>

                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => onEdit(cat)}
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

      <CategoryMobileCards
        categories={categories}
        isPending={isPending}
        onToggle={handleToggleRequest}
        onEdit={onEdit}
      />

      <ConfirmTaxonomyToggleModal
        isOpen={Boolean(pendingDisableCat)}
        onClose={() => !isPending && setPendingDisableCat(null)}
        onConfirm={() => pendingDisableCat && executeToggle(pendingDisableCat)}
        isPending={isPending}
        kind="category"
        itemName={pendingDisableCat?.name ?? ""}
        techniciansCount={pendingDisableCat?.technicians_count ?? 0}
      />
    </div>
  );
};
