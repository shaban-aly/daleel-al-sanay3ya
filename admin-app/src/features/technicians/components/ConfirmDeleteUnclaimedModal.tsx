"use client";

import * as React from "react";
import { Modal, Button } from "@/components/ui";
import { AlertCircle, AlertTriangle, Trash2, X } from "lucide-react";
import type { TechnicianListItem } from "../types";

export interface ConfirmDeleteUnclaimedModalProps {
  isOpen: boolean;
  onClose: () => void;
  technician: TechnicianListItem | null;
  onConfirmDelete: (tech: TechnicianListItem) => Promise<unknown>;
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
}

export const ConfirmDeleteUnclaimedModal: React.FC<
  ConfirmDeleteUnclaimedModalProps
> = ({
  isOpen,
  onClose,
  technician,
  onConfirmDelete,
  isProcessing,
  modalError,
  onClearError,
}) => {
  if (!technician) return null;

  const isClaimedAccount = technician.user_id !== null;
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
      closeOnBackdropClick={false}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2 text-foreground">
          <AlertTriangle className="size-5 text-danger shrink-0" aria-hidden="true" />
          <span>تأكيد الحذف النهائي للصنايعي</span>
        </div>
      }
      description={
        isClaimedAccount
          ? `حذف نهائي لحساب الصنايعي: ${technician.full_name}`
          : `حذف نهائي للسجل المضاف إدارياً: ${technician.full_name}`
      }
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
        {modalError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2.5 rounded-xl bg-danger/15 border border-danger p-3 text-xs font-semibold text-foreground"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle
                className="size-4 text-danger shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="leading-relaxed">{modalError}</span>
            </div>
            {onClearError && (
              <button
                type="button"
                onClick={onClearError}
                aria-label="إغلاق رسالة الخطأ"
                className="text-muted-foreground hover:text-foreground shrink-0 rounded p-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        <div className="bg-danger/10 border border-danger/30 rounded-xl p-3.5 text-xs space-y-1.5">
          <p className="font-bold text-foreground flex items-center gap-1.5">
            <AlertTriangle className="size-4 text-danger shrink-0" aria-hidden="true" />
            <span>تحذير: هذا الإجراء نهائي ولا يمكن التراجع عنه!</span>
          </p>
          <p className="text-foreground leading-relaxed">
            {isClaimedAccount ? (
              <>
                سيتم حذف ملف الصنايعي <strong>{technician.full_name}</strong>{" "}
                نهائياً من قاعدة البيانات مع إزالة صورته الشخصية، صورة البطاقة
                الشخصية، صور إيصالات الاشتراك، وجميع تقييماته وطلبات الاشتراك
                وإحصائياته المرتبطة.
              </>
            ) : (
              <>
                سيتم حذف ملف الصنايعي <strong>{technician.full_name}</strong>{" "}
                نهائياً من قاعدة البيانات مع إزالة صورته الشخصية وجميع تقييماته
                وإحصائياته المرتبطة.
              </>
            )}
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
                remainingDays > 0
                  ? "inline-flex items-center rounded-full px-2 py-0.5 bg-warning text-on-warning"
                  : "text-muted-foreground"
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
