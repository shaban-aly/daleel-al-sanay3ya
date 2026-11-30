"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Input, Button, Modal } from "@/components/ui";
import {
  Category,
  TaxonomyFeedback,
  COMMON_TRADE_ICONS,
} from "../types";
import { createCategory, updateCategory } from "../actions";
import { CategoryPreviewCard } from "./CategoryPreviewCard";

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
  const formId = React.useId();
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [icon, setIcon] = React.useState("wrench");
  const [technicianTitle, setTechnicianTitle] = React.useState("");
  const [pluralTitle, setPluralTitle] = React.useState("");
  const [shortName, setShortName] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState(0);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const [prevTrigger, setPrevTrigger] = React.useState<{
    isOpen: boolean;
    id: string | null;
    defaultSortOrder: number;
  }>({ isOpen: false, id: null, defaultSortOrder });

  const currentCatId = category?.id ?? null;
  if (
    isOpen !== prevTrigger.isOpen ||
    currentCatId !== prevTrigger.id ||
    defaultSortOrder !== prevTrigger.defaultSortOrder
  ) {
    setPrevTrigger({ isOpen, id: currentCatId, defaultSortOrder });
    if (isOpen) {
      if (category) {
        setName(category.name);
        setSlug(category.slug);
        setIcon(category.icon || "wrench");
        setTechnicianTitle(category.technician_title || "");
        setPluralTitle(category.plural_title || "");
        setShortName(category.short_name || "");
        setSortOrder(category.sort_order);
      } else {
        setName("");
        setSlug("");
        setIcon("wrench");
        setTechnicianTitle("");
        setPluralTitle("");
        setShortName("");
        setSortOrder(defaultSortOrder);
      }
      setErrors({});
      setSubmitError(null);
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrors({ name: "اسم المهنة مطلوب" });
      return;
    }
    setSubmitError(null);

    startTransition(async () => {
      try {
        const payload = {
          name,
          slug,
          icon,
          technician_title: technicianTitle,
          plural_title: pluralTitle,
          short_name: shortName,
          sort_order: sortOrder,
        };
        const res = category
          ? await updateCategory(category.id, payload)
          : await createCategory(payload);

        if (res.success) {
          onFeedback({
            type: "success",
            message: category
              ? "تم تحديث المهنة بنجاح."
              : "تمت إضافة المهنة الجديدة بنجاح.",
          });
        } else {
          setSubmitError(res.error || "حدث خطأ أثناء حفظ المهنة.");
        }
      } catch {
        setSubmitError("حدث خطأ غير متوقع أثناء حفظ المهنة.");
      }
    });
  };

  const handleClose = () => {
    if (!isPending) onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      closeOnBackdropClick={false}
      title={category ? "تعديل المهنة" : "إضافة مهنة جديدة"}
      description="المهن المتاحة ستظهر للصنايعية أثناء التسجيل وللعملاء في شريط الفلاتر"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            isLoading={isPending}
            loadingText="جاري الحفظ…"
            className="w-full sm:w-auto"
          >
            {category ? "حفظ التعديلات" : "إضافة المهنة"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} autoComplete="off" className="space-y-4 pt-2">
        {submitError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-danger/15 border border-danger text-xs font-semibold text-foreground flex items-center gap-2"
          >
            <AlertCircle className="size-4 text-danger shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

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
          label={<>الرابط اللطيف (<span dir="ltr">Slug</span>)</>}
          dir="ltr"
          placeholder="يُترك فارغاً للتوليد التلقائي من الاسم"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          helperText={<>يُستخدم في روابط التصفية والبحث (مثال: <span dir="ltr">plumbing</span>)</>}
        />

        <div className="space-y-1.5">
          <span id="category-icon-label" className="block text-sm font-semibold text-foreground">
            أيقونة المهنة
          </span>
          <div
            role="group"
            aria-labelledby="category-icon-label"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 border border-border rounded-xl bg-elevated"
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
                  className={`min-h-11 flex items-center gap-2 p-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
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
            يمكنك أيضاً كتابة اسم مخصص لأيقونة من مكتبة{" "}
            <span dir="ltr">Lucide</span> أدناه
          </p>
          <Input
            id="category-custom-icon"
            dir="ltr"
            aria-label="اسم أيقونة المهنة المخصص"
            placeholder="wrench, zap, hammer"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
          />
        </div>

        {/* قسم المسميات السياقية حسب مكان العرض */}
        <div className="space-y-3 pt-3 border-t border-border">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-foreground">
              المسميات السياقية حسب مكان العرض (اختياري)
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              تخصيص صياغة المسمى حسب سياق العرض. عند خلو أي حقل، سيُعتمد اسم المهنة الأساسي تلقائياً.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="لقب الفني المفرد"
              placeholder="مثال: سباك، فني تكييف، كهربائي"
              value={technicianTitle}
              onChange={(e) => setTechnicianTitle(e.target.value)}
              helperText="يُعرض في كروت الفنيين"
            />

            <Input
              label="مسمى الجمع (للعناوين)"
              placeholder="مثال: سباكين، فنيي تكييف، كهربائية"
              value={pluralTitle}
              onChange={(e) => setPluralTitle(e.target.value)}
              helperText={<>يُعرض في عناوين القوائم والـ <span dir="ltr">SEO</span></>}
            />

            <Input
              label="الاسم المختصر (للفلاتر)"
              placeholder="مثال: سباكة، تكييف، كهرباء"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              helperText="يُعرض في أزرار الفلاتر والموبايل"
            />
          </div>

          {/* بطاقة المعاينة الحية */}
          <CategoryPreviewCard
            name={name}
            technicianTitle={technicianTitle}
            pluralTitle={pluralTitle}
            shortName={shortName}
          />
        </div>

        <Input
          type="number"
          dir="ltr"
          label={<>ترتيب العرض (<span dir="ltr">sort_order</span>)</>}
          placeholder="0"
          value={sortOrder}
          onChange={(e) => setSortOrder(Number(e.target.value))}
          helperText="الرقم الأقل يظهر أولاً في الفلاتر والقوائم"
        />
      </form>
    </Modal>
  );
};
