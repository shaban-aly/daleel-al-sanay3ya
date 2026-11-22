"use client";

import * as React from "react";
import { Input, Button, Modal } from "@/components/ui";
import {
  Category,
  TaxonomyFeedback,
  COMMON_TRADE_ICONS,
} from "../types";
import { createCategory, updateCategory } from "../actions";

export interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  defaultSortOrder?: number;
  onFeedback: (feedback: TaxonomyFeedback) => void;
}

export const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  onClose,
  category,
  defaultSortOrder = 0,
  onFeedback,
}) => {
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [icon, setIcon] = React.useState("wrench");
  const [sortOrder, setSortOrder] = React.useState(0);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (isOpen) {
      if (category) {
        setName(category.name);
        setSlug(category.slug);
        setIcon(category.icon || "wrench");
        setSortOrder(category.sort_order);
      } else {
        setName("");
        setSlug("");
        setIcon("wrench");
        setSortOrder(defaultSortOrder);
      }
      setErrors({});
    }
  }, [isOpen, category, defaultSortOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrors({ name: "اسم المهنة مطلوب" });
      return;
    }

    startTransition(async () => {
      let res;
      if (category) {
        res = await updateCategory(category.id, {
          name,
          slug,
          icon,
          sort_order: sortOrder,
        });
      } else {
        res = await createCategory({
          name,
          slug,
          icon,
          sort_order: sortOrder,
        });
      }

      if (res.success) {
        onFeedback({
          type: "success",
          message: category
            ? "تم تحديث المهنة بنجاح."
            : "تمت إضافة المهنة الجديدة بنجاح.",
        });
        onClose();
      } else {
        onFeedback({
          type: "error",
          message: res.error || "حدث خطأ أثناء حفظ المهنة.",
        });
      }
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={category ? "تعديل المهنة" : "إضافة مهنة جديدة"}
      description="المهن المتاحة ستظهر للصنايعية أثناء التسجيل وللعملاء في شريط الفلاتر"
    >
      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 pt-2">
        <Input
          label="اسم المهنة"
          placeholder="مثال: سباكة وصحي، كهربائي منازل…"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) {
              setErrors((prev) => ({ ...prev, name: "" }));
            }
          }}
          error={errors.name}
          required
        />

        <Input
          label="الرابط اللطيف (Slug)"
          placeholder="يُترك فارغاً للتوليد التلقائي من الاسم"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          helperText="يُستخدم في روابط التصفية والبحث (مثال: plumbing)"
        />

        <div className="space-y-1.5">
          <label id="category-icon-label" className="block text-sm font-semibold text-foreground">
            أيقونة المهنة
          </label>
          <div
            role="group"
            aria-labelledby="category-icon-label"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 max-h-40 overflow-y-auto overscroll-contain p-1 border border-border rounded-xl bg-elevated"
          >
            {COMMON_TRADE_ICONS.map((item) => {
              const Icon = item.icon;
              const isSelected = icon === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIcon(item.id)}
                  aria-pressed={isSelected}
                  className={`min-h-10 flex items-center gap-2 p-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-accent text-on-accent border-accent"
                      : "bg-card text-foreground border-border hover:bg-popover"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            يمكنك أيضاً كتابة اسم مخصص لأيقونة من مكتبة Lucide أدناه
          </p>
          <Input
            id="category-custom-icon"
            aria-label="اسم أيقونة المهنة المخصص"
            placeholder="اسم الأيقونة (مثل: wrench, zap, hammer)"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
          />
        </div>

        <Input
          type="number"
          label="ترتيب العرض (sort_order)"
          placeholder="0"
          value={sortOrder}
          onChange={(e) => setSortOrder(Number(e.target.value))}
          helperText="الرقم الأقل يظهر أولاً في الفلاتر والقوائم"
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isPending}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isPending}
            loadingText="جاري الحفظ…"
          >
            {category ? "حفظ التعديلات" : "إضافة المهنة"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
