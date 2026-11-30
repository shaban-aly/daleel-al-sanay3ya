"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button, Input, Modal } from "@/components/ui";
import { normalizeDigits } from "@/lib/utils";
import { updateSubscriptionPlanAction } from "../actions";
import type { SubscriptionPlanRow } from "../types";

export interface EditPlanModalProps {
  plan: SubscriptionPlanRow | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const EditPlanModal: React.FC<EditPlanModalProps> = ({
  plan,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const router = useRouter();
  const [nameAr, setNameAr] = React.useState(plan?.name_ar ?? "");
  const [durationDays, setDurationDays] = React.useState(
    plan ? String(plan.duration_days) : "30"
  );
  const [priceEgp, setPriceEgp] = React.useState(
    plan ? String(plan.price_egp) : "500"
  );
  const [sortOrder, setSortOrder] = React.useState(
    plan ? String(plan.sort_order) : "1"
  );
  const [isActive, setIsActive] = React.useState(plan?.is_active ?? true);
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan) return;

    setError(null);
    const parsedDays = Number(normalizeDigits(durationDays).trim());
    const parsedPrice = Number(normalizeDigits(priceEgp).trim());
    const parsedOrder = Number(normalizeDigits(sortOrder).trim());

    if (!nameAr.trim()) {
      setError("يُرجى إدخال اسم الباقة بالعربية.");
      return;
    }
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 730) {
      setError("مدة الباقة يجب أن تكون عدداً صحيحاً بين 1 و 730 يوماً.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 1) {
      setError("سعر الباقة يجب أن يكون 1 جنيه مصري على الأقل.");
      return;
    }
    if (!Number.isInteger(parsedOrder)) {
      setError("ترتيب العرض يجب أن يكون عدداً صحيحاً.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await updateSubscriptionPlanAction({
        code: plan.code,
        name_ar: nameAr.trim(),
        duration_days: parsedDays,
        price_egp: Math.round(parsedPrice),
        is_active: isActive,
        sort_order: parsedOrder,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      onSuccess(`تم تحديث باقة "${nameAr.trim()}" بنجاح.`);
      onClose();
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen && Boolean(plan)}
      onClose={onClose}
      title={plan ? `تعديل باقة: ${plan.name_ar}` : "تعديل الباقة"}
      description="تعديل بيانات باقة الاشتراك الظاهرة للصنايعية"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
          >
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <Input
          label="اسم الباقة بالعربية"
          value={nameAr}
          onChange={(e) => setNameAr(e.target.value)}
          placeholder="مثال: شهر واحد"
          required
          disabled={isSubmitting}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="المدة (بالأيام)"
            type="number"
            dir="ltr"
            min={1}
            max={730}
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            required
            disabled={isSubmitting}
            className="tabular-nums"
          />

          <Input
            label="السعر (جنيه مصري)"
            type="number"
            dir="ltr"
            min={1}
            value={priceEgp}
            onChange={(e) => setPriceEgp(e.target.value)}
            required
            disabled={isSubmitting}
            className="tabular-nums"
          />
        </div>

        <Input
          label="ترتيب العرض"
          type="number"
          dir="ltr"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          required
          disabled={isSubmitting}
          className="tabular-nums"
        />

        <label className="flex items-center gap-3 rounded-xl border border-border bg-elevated p-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            disabled={isSubmitting}
            className="size-4 accent-accent rounded cursor-pointer"
          />
          <div>
            <span className="block text-sm font-semibold text-foreground">
              باقة مفعّلة
            </span>
            <span className="block text-xs text-muted-foreground">
              تظهر الباقة المفعّلة للصنايعية عند تجديد الاشتراك
            </span>
          </div>
        </label>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="جاري الحفظ..."
          >
            حفظ التعديلات
          </Button>
        </div>
      </form>
    </Modal>
  );
};
