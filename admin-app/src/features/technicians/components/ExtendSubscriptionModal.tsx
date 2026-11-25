"use client";

import * as React from "react";
import { Modal, Button } from "@/components/ui";
import { Calendar, AlertCircle, Clock } from "lucide-react";
import type { TechnicianListItem } from "../queries";

export interface ExtendSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  technician: TechnicianListItem | null;
  onConfirmExtend: (tech: TechnicianListItem, days: number) => Promise<void>;
  isProcessing: boolean;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "بدون اشتراك سابق";
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat("ar-EG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(d);
  } catch {
    return dateStr;
  }
}

function calculateProjectedEndDate(
  currentEndDate: string | null,
  days: number
): string {
  const base = currentEndDate ? new Date(currentEndDate).getTime() : Date.now();
  const start = Math.max(base, Date.now());
  const newDate = new Date(start + days * 24 * 60 * 60 * 1000);
  return formatDate(newDate.toISOString());
}

export const ExtendSubscriptionModal: React.FC<ExtendSubscriptionModalProps> = ({
  isOpen,
  onClose,
  technician,
  onConfirmExtend,
  isProcessing,
}) => {
  const [selectedDays, setSelectedDays] = React.useState<number>(30);

  // إعادة ضبط الأيام الافتراضية عند فتح المودال
  const [prevResetKey, setPrevResetKey] = React.useState<string | null>(null);
  const resetKey = isOpen && technician ? technician.id : null;
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    if (isOpen) {
      setSelectedDays(30);
    }
  }

  if (!technician) return null;

  const currentStatusLabel = technician.subscription_ends_at ? (
    technician.is_subscription_active ? (
      <>
        نشط (متبقي{" "}
        <span dir="ltr" className="tabular-nums font-mono">
          {technician.days_remaining}
        </span>{" "}
        يوم)
      </>
    ) : (
      "منتهي الصلاحية"
    )
  ) : (
    "بدون اشتراك سابق"
  );

  const projectedDate = calculateProjectedEndDate(
    technician.subscription_ends_at,
    selectedDays
  );

  const handleConfirm = async () => {
    await onConfirmExtend(technician, selectedDays);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2">
          <Calendar className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>تمديد اشتراك الصنايعي</span>
        </div>
      }
      description={`تمديد صلاحية ظهور الصنايعي ${technician.full_name} في الدليل العام`}
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isProcessing}
          >
            إلغاء
          </Button>
          <Button
            type="button"
            variant="action"
            onClick={handleConfirm}
            isLoading={isProcessing}
            loadingText="جاري التمديد…"
            icon={<Clock className="size-4 shrink-0" aria-hidden="true" />}
          >
            تأكيد التمديد (+<span dir="ltr" className="tabular-nums font-mono">{selectedDays}</span> يوم)
          </Button>
        </div>
      }
    >
      <div className="space-y-4 py-1 text-sm text-foreground">
        {/* ملخص بيانات الصنايعي */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-2">
          <div className="flex justify-between items-center text-xs text-muted-foreground pb-2 border-b border-border">
            <span>اسم الصنايعي:</span>
            <span className="font-bold text-foreground text-sm">
              {technician.full_name}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs text-muted-foreground pb-2 border-b border-border">
            <span>المهنة والمنطقة:</span>
            <span className="font-medium text-foreground">
              {technician.category_name} — {technician.area_name}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs text-muted-foreground pb-2 border-b border-border">
            <span>تاريخ الانتهاء الحالي:</span>
            <span className="font-medium text-foreground flex items-center gap-1.5">
              <span dir="ltr" className="tabular-nums font-mono">
                {formatDate(technician.subscription_ends_at)}
              </span>
              <span>({currentStatusLabel})</span>
            </span>
          </div>
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span>التاريخ الجديد المتوقع بعد التمديد:</span>
            <span className="font-bold text-action text-sm font-mono" dir="ltr">
              <span className="tabular-nums">{projectedDate}</span>
            </span>
          </div>
        </div>

        {/* خيارات مدة التمديد */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-foreground">
            اختر مدة التمديد:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[30, 60, 90].map((days) => {
              const isSelected = selectedDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => setSelectedDays(days)}
                  disabled={isProcessing}
                  className={`min-h-11 py-2 px-3 text-center rounded-xl text-xs font-bold border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-accent text-on-accent border-accent shadow-xs"
                      : "bg-card text-foreground border-border hover:bg-elevated"
                  }`}
                >
                  {days === 30 ? (
                    <>
                      شهر (<span dir="ltr" className="tabular-nums font-mono">30</span> يوم)
                    </>
                  ) : days === 60 ? (
                    <>
                      شهران (<span dir="ltr" className="tabular-nums font-mono">60</span> يوم)
                    </>
                  ) : (
                    <>
                      3 أشهر (<span dir="ltr" className="tabular-nums font-mono">90</span> يوم)
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* تنبيه منع التمديد المزدوج */}
        <div className="bg-elevated border border-border-strong rounded-xl p-3 flex items-start gap-2.5 text-xs text-muted-foreground">
          <AlertCircle className="size-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="text-foreground">تنبيه هام:</strong> إذا كان لدى الصنايعي طلب إيصال دفع قيد المراجعة في قسم الاشتراكات، سيتم منع التمديد اليدوي وإلزامك باعتماد الإيصال من هناك لتوثيق المعاملة المالية.
          </p>
        </div>
      </div>
    </Modal>
  );
};
