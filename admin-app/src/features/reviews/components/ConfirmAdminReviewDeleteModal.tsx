"use client";

import * as React from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { Modal, Button } from "@/components/ui";

export interface ConfirmAdminReviewDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isProcessing: boolean;
  reviewerName: string;
  technicianName: string;
}

export const ConfirmAdminReviewDeleteModal: React.FC<
  ConfirmAdminReviewDeleteModalProps
> = ({
  isOpen,
  onClose,
  onConfirm,
  isProcessing,
  reviewerName,
  technicianName,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      closeOnBackdropClick={!isProcessing}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertTriangle className="size-4.5" aria-hidden="true" />
          </div>
          <span>تأكيد حذف التقييم</span>
        </div>
      }
      description={`حذف تقييم ${reviewerName} للصنايعي ${technicianName}`}
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isProcessing}
            className="min-h-11 text-sm flex-1 sm:flex-initial"
          >
            تراجع
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={onConfirm}
            isLoading={isProcessing}
            loadingText="جاري الحذف..."
            icon={<Trash2 className="size-4" />}
            className="min-h-11 text-sm flex-1 sm:flex-initial"
          >
            تأكيد الحذف
          </Button>
        </div>
      }
    >
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-sm text-foreground leading-relaxed">
        <p className="font-semibold text-foreground">
          هل أنت متأكد من حذف هذا التقييم نهائياً؟ سيتم إعادة حساب متوسط تقييم
          الصنايعي تلقائياً، ولا يمكن التراجع عن هذا الإجراء.
        </p>
      </div>
    </Modal>
  );
};
