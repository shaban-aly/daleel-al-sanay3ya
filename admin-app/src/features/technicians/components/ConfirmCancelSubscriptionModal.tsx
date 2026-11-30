"use client";

import * as React from "react";
import { Modal, Button } from "@/components/ui";
import { AlertCircle, AlertTriangle, CalendarX, X } from "lucide-react";
import type { TechnicianListItem } from "../types";

export interface ConfirmCancelSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  technician: TechnicianListItem | null;
  onConfirmCancel: (
    tech: TechnicianListItem,
    adminNote?: string
  ) => Promise<unknown>;
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
}

export const ConfirmCancelSubscriptionModal: React.FC<
  ConfirmCancelSubscriptionModalProps
> = ({
  isOpen,
  onClose,
  technician,
  onConfirmCancel,
  isProcessing,
  modalError,
  onClearError,
}) => {
  const [adminNote, setAdminNote] = React.useState("");

  if (!technician) return null;

  const handleClose = () => {
    if (isProcessing) return;
    setAdminNote("");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      closeOnBackdropClick={false}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2 text-foreground">
          <CalendarX className="size-5 text-danger shrink-0" aria-hidden="true" />
          <span>تأكيد إلغاء الاشتراك</span>
        </div>
      }
      description={`إلغاء اشتراك الصنايعي: ${technician.full_name}`}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isProcessing}
            className="w-full sm:w-auto"
          >
            تراجع
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => onConfirmCancel(technician, adminNote)}
            isLoading={isProcessing}
            loadingText="جاري إلغاء الاشتراك…"
            icon={<CalendarX className="size-4 shrink-0" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            تأكيد إلغاء الاشتراك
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

        <div className="bg-warning/15 border border-warning/40 rounded-xl p-3.5 text-xs space-y-1.5">
          <p className="font-bold text-foreground flex items-center gap-1.5">
            <AlertTriangle className="size-4 text-warning shrink-0" aria-hidden="true" />
            <span>ماذا سيحدث عند إلغاء الاشتراك؟</span>
          </p>
          <p className="text-foreground leading-relaxed">
            سيتم إنهاء اشتراك <strong>{technician.full_name}</strong> فوراً
            وإخفاؤه من الدليل العام، وإغلاق أي طلبات تجديد معلقة، مع بقاء
            إمكانية تجديد الاشتراك لاحقاً.
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="cancel-sub-admin-note"
            className="block text-xs font-semibold text-foreground"
          >
            ملاحظة الإدارة (اختياري)
          </label>
          <textarea
            id="cancel-sub-admin-note"
            rows={2}
            maxLength={500}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            disabled={isProcessing}
            placeholder="سبب إلغاء الاشتراك (اختياري)…"
            className="w-full rounded-xl border border-border bg-elevated px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
          />
        </div>
      </div>
    </Modal>
  );
};
