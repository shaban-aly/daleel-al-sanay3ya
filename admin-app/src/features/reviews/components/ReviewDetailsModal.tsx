"use client";

import * as React from "react";
import { AlertCircle, Star, EyeOff, CheckCircle2, Save, Trash2 } from "lucide-react";
import { Modal, Button, Textarea } from "@/components/ui";
import type { AdminReviewItem, ReviewStatus } from "../types";
import { ConfirmAdminReviewDeleteModal } from "./ConfirmAdminReviewDeleteModal";
import { ReviewSummaryCard } from "./ReviewSummaryCard";

export interface ReviewDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  review: AdminReviewItem | null;
  onToggleVisibility: (input: {
    reviewId: string;
    nextStatus: ReviewStatus;
    hiddenReason?: string;
    adminNote?: string;
  }) => Promise<void>;
  onSaveNote: (reviewId: string, adminNote: string) => Promise<void>;
  onDelete: (reviewId: string) => Promise<void>;
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
}

export const ReviewDetailsModal: React.FC<ReviewDetailsModalProps> = ({
  isOpen,
  onClose,
  review,
  onToggleVisibility,
  onSaveNote,
  onDelete,
  isProcessing,
  modalError,
  onClearError,
}) => {
  const [hiddenReason, setHiddenReason] = React.useState(review?.hidden_reason ?? "");
  const [adminNote, setAdminNote] = React.useState(review?.admin_note ?? "");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [pendingAction, setPendingAction] = React.useState<"note" | "toggle" | null>(null);

  const currentReviewId = review?.id ?? null;
  const [prevReviewId, setPrevReviewId] = React.useState<string | null>(currentReviewId);
  if (currentReviewId !== prevReviewId) {
    setPrevReviewId(currentReviewId);
    setHiddenReason(review?.hidden_reason ?? "");
    setAdminNote(review?.admin_note ?? "");
    setFormError(null);
    setConfirmDelete(false);
    setPendingAction(null);
  }

  if (!review) return null;

  const nextStatus: ReviewStatus = review.status === "published" ? "hidden" : "published";

  const handleFieldChange =
    (setter: React.Dispatch<React.SetStateAction<string>>) =>
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setter(e.target.value);
      if (formError) setFormError(null);
      if (modalError && onClearError) onClearError();
    };

  const validateLengths = (): boolean => {
    if (hiddenReason.trim().length > 500) {
      setFormError("يجب ألا يتجاوز سبب الإخفاء 500 حرف");
      return false;
    }
    if (adminNote.trim().length > 500) {
      setFormError("يجب ألا تتجاوز ملاحظة الإدارة 500 حرف");
      return false;
    }
    setFormError(null);
    return true;
  };

  const handleToggle = async () => {
    if (!validateLengths()) return;
    setPendingAction("toggle");
    try {
      await onToggleVisibility({
        reviewId: review.id,
        nextStatus,
        hiddenReason,
        adminNote,
      });
    } finally {
      setPendingAction(null);
    }
  };

  const handleSaveNote = async () => {
    if (!validateLengths()) return;
    setPendingAction("note");
    try {
      await onSaveNote(review.id, adminNote);
    } finally {
      setPendingAction(null);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await onDelete(review.id);
    } finally {
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={isProcessing || confirmDelete ? () => {} : onClose}
        closeOnBackdropClick={false}
        maxWidth="xl"
        title={
          <div className="flex items-center gap-2">
            <Star className="size-5 text-warning fill-warning shrink-0" aria-hidden="true" />
            <span>تفاصيل التقييم وإدارته</span>
          </div>
        }
        description={`تقييم ${review.reviewer_name} للصنايعي ${review.technician_name}`}
        footer={
          <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={isProcessing}
                className="min-h-11 text-sm flex-1 sm:flex-initial"
              >
                إغلاق
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => setConfirmDelete(true)}
                disabled={isProcessing}
                icon={<Trash2 className="size-4" />}
                className="min-h-11 text-sm flex-1 sm:flex-initial"
              >
                حذف نهائي
              </Button>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <Button
                type="button"
                variant="secondary"
                onClick={handleSaveNote}
                disabled={isProcessing}
                isLoading={pendingAction === "note"}
                loadingText="جاري الحفظ..."
                icon={<Save className="size-4" aria-hidden="true" />}
                className="min-h-11 text-sm w-full sm:w-auto"
              >
                حفظ الملاحظة
              </Button>
              <Button
                type="button"
                variant={review.status === "published" ? "danger" : "action"}
                onClick={handleToggle}
                disabled={isProcessing}
                isLoading={pendingAction === "toggle"}
                loadingText="جاري التنفيذ..."
                icon={review.status === "published" ? <EyeOff className="size-4" aria-hidden="true" /> : <CheckCircle2 className="size-4" aria-hidden="true" />}
                className="min-h-11 text-sm w-full sm:w-auto"
              >
                {review.status === "published" ? "إخفاء التقييم" : "إعادة نشر التقييم"}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4 min-w-0">
          {modalError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger bg-danger/15 p-3 text-xs font-bold text-foreground">
              <AlertCircle className="size-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
              <span>{modalError}</span>
            </div>
          )}

          <ReviewSummaryCard review={review} />

          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-foreground">نص التقييم</p>
            <div className="bg-card border border-border rounded-xl p-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words">
              {review.comment?.trim() || "لا يوجد تعليق مكتوب (تقييم بالنجوم فقط)."}
            </div>
          </div>

          <div className="space-y-3 pt-1 min-w-0">
            <Textarea
              label="سبب الإخفاء (يُحفظ عند إخفاء التقييم)"
              value={hiddenReason}
              onChange={handleFieldChange(setHiddenReason)}
              rows={2}
              maxLength={500}
              disabled={isProcessing}
              placeholder="مثال: تعليق غير لائق أو مخالف لشروط المنصة (اختياري)..."
            />

            <Textarea
              label="ملاحظة إدارية (داخلية)"
              value={adminNote}
              onChange={handleFieldChange(setAdminNote)}
              rows={2}
              maxLength={500}
              disabled={isProcessing}
              placeholder="ملاحظة داخلية للإدارة حول هذا التقييم (بحد أقصى 500 حرف)..."
              error={formError ?? undefined}
            />
          </div>
        </div>
      </Modal>

      <ConfirmAdminReviewDeleteModal
        isOpen={isOpen && confirmDelete}
        onClose={() => {
          if (!isProcessing) setConfirmDelete(false);
        }}
        onConfirm={handleConfirmDelete}
        isProcessing={isProcessing}
        reviewerName={review.reviewer_name}
        technicianName={review.technician_name}
      />
    </>
  );
};
