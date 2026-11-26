"use client";

import * as React from "react";
import { Modal, Button } from "@/components/ui";
import { AlertTriangle, Trash2 } from "lucide-react";
import type { TechnicianListItem } from "../types";

export interface ConfirmDeleteUnclaimedModalProps {
  isOpen: boolean;
  onClose: () => void;
  technician: TechnicianListItem | null;
  onConfirmDelete: (tech: TechnicianListItem) => Promise<void>;
  isProcessing: boolean;
}

export const ConfirmDeleteUnclaimedModal: React.FC<
  ConfirmDeleteUnclaimedModalProps
> = ({ isOpen, onClose, technician, onConfirmDelete, isProcessing }) => {
  if (!technician || technician.user_id !== null) return null;

  const remainingDays =
    technician.is_subscription_active &&
    technician.days_remaining !== null &&
    technician.days_remaining > 0
      ? technician.days_remaining
      : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2 text-danger">
          <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
          <span>تأكيد الحذف النهائي للصنايعي</span>
        </div>
      }
      description={`حذف نهائي للسجل المضاف إدارياً: ${technician.full_name}`}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isProcessing}
            className="w-full sm:w-auto"
          >
            إلغاء
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => onConfirmDelete(technician)}
            isLoading={isProcessing}
            loadingText="جاري الحذف النهائي…"
            icon={<Trash2 className="size-4 shrink-0" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            تأكيد الحذف النهائي
          </Button>
        </div>
      }
    >
      <div className="space-y-4 py-1 text-sm text-foreground">
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-3.5 text-xs space-y-1.5">
          <p className="font-bold text-danger">
            تحذير: هذا الإجراء نهائي ولا يمكن التراجع عنه!
          </p>
          <p className="text-foreground leading-relaxed">
            سيتم حذف ملف الصنايعي <strong>{technician.full_name}</strong>{" "}
            نهائياً من قاعدة البيانات مع إزالة صورته الشخصية وجميع تقييماته
            وإحصائياته المرتبطة.
          </p>
        </div>

        <div className="bg-elevated border border-border rounded-xl p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="text-muted-foreground">عدد التقييمات المرتبطة:</span>
            <strong dir="ltr" className="tabular-nums text-foreground font-mono">
              {technician.reviews_count}
            </strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              أيام الاشتراك النشط المتبقية:
            </span>
            <strong
              dir="ltr"
              className={`tabular-nums font-mono ${
                remainingDays > 0 ? "text-warning" : "text-muted-foreground"
              }`}
            >
              {remainingDays} يوم
            </strong>
          </div>
        </div>
      </div>
    </Modal>
  );
};
