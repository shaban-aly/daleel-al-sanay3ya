"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Input, Button, Modal } from "@/components/ui";
import { Area, TaxonomyFeedback } from "../types";
import { createArea, updateArea } from "../area-actions";

export interface AreaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  area: Area | null;
  defaultSortOrder?: number;
  onFeedback: (feedback: TaxonomyFeedback) => void;
}

export const AreaFormModal: React.FC<AreaFormModalProps> = ({
  isOpen,
  onClose,
  area,
  defaultSortOrder = 0,
  onFeedback,
}) => {
  const formId = React.useId();
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState(0);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const [prevTrigger, setPrevTrigger] = React.useState<{
    isOpen: boolean;
    id: string | null;
    defaultSortOrder: number;
  }>({ isOpen: false, id: null, defaultSortOrder });

  const currentAreaId = area?.id ?? null;
  if (
    isOpen !== prevTrigger.isOpen ||
    currentAreaId !== prevTrigger.id ||
    defaultSortOrder !== prevTrigger.defaultSortOrder
  ) {
    setPrevTrigger({ isOpen, id: currentAreaId, defaultSortOrder });
    if (isOpen) {
      if (area) {
        setName(area.name);
        setSlug(area.slug);
        setSortOrder(area.sort_order);
      } else {
        setName("");
        setSlug("");
        setSortOrder(defaultSortOrder);
      }
      setErrors({});
      setSubmitError(null);
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrors({ name: "اسم المنطقة مطلوب" });
      return;
    }
    setSubmitError(null);

    startTransition(async () => {
      try {
        const payload = {
          name,
          slug,
          sort_order: sortOrder,
        };
        const res = area
          ? await updateArea(area.id, payload)
          : await createArea(payload);

        if (res.success) {
          onFeedback({
            type: "success",
            message: area
              ? "تم تحديث المنطقة بنجاح."
              : "تمت إضافة المنطقة الجديدة بنجاح.",
          });
        } else {
          setSubmitError(res.error || "حدث خطأ أثناء حفظ المنطقة.");
        }
      } catch {
        setSubmitError("حدث خطأ غير متوقع أثناء حفظ المنطقة.");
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
      title={area ? "تعديل المنطقة" : "إضافة منطقة جديدة"}
      description="المناطق الجغرافية التي يخدمها الصنايعية في المنصة"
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
            {area ? "حفظ التعديلات" : "إضافة المنطقة"}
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
          label="اسم المنطقة"
          placeholder="مثال: السويس, فيصل, الصباح, الامل…"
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
          label={
            <>
              الرابط اللطيف (<span dir="ltr">Slug</span>)
            </>
          }
          dir="ltr"
          placeholder="يُترك فارغاً للتوليد التلقائي من الاسم"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          helperText={
            <>
              يُستخدم في روابط التصفية والبحث (مثال:{" "}
              <span dir="ltr">nasr-city</span>)
            </>
          }
        />

        <Input
          type="number"
          dir="ltr"
          label={
            <>
              ترتيب العرض (<span dir="ltr">sort_order</span>)
            </>
          }
          placeholder="0"
          value={sortOrder}
          onChange={(e) => setSortOrder(Number(e.target.value))}
          helperText="الرقم الأقل يظهر أولاً في الفلاتر والقوائم"
        />
      </form>
    </Modal>
  );
};
