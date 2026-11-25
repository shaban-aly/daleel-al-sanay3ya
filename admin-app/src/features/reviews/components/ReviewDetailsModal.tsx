"use client";

import * as React from "react";
import {
  AlertCircle,
  Star,
  EyeOff,
  CheckCircle2,
  Save,
  Trash2,
  User,
  Wrench,
} from "lucide-react";
import { Modal, Button, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { AdminReviewItem, ReviewStatus } from "../types";
import { formatReviewDate, REVIEW_STATUS_META } from "./review-config";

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
  const [hiddenReason, setHiddenReason] = React.useState(
    review?.hidden_reason ?? ""
  );
  const [adminNote, setAdminNote] = React.useState(review?.admin_note ?? "");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  if (!review) return null;

  const statusMeta = REVIEW_STATUS_META[review.status];
  const nextStatus: ReviewStatus =
    review.status === "published" ? "hidden" : "published";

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
    await onToggleVisibility({
      reviewId: review.id,
      nextStatus,
      hiddenReason,
      adminNote,
    });
  };

  const handleSaveNote = async () => {
    if (!validateLengths()) return;
    await onSaveNote(review.id, adminNote);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      maxWidth="xl"
      title={
        <div className="flex items-center gap-2">
          <Star className="size-5 text-warning fill-warning shrink-0" aria-hidden="true" />
          <span>تفاصيل التقييم وإدارته</span>
        </div>
      }
      description={`تقييم ${review.reviewer_name} للصنايعي ${review.technician_name}`}
      footer={
        <div className="flex flex-col gap-3 w-full">
          {confirmDelete && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 bg-danger/10 border border-danger/30 rounded-xl p-3">
              <span className="text-xs font-bold text-danger">
                هل أنت متأكد من حذف هذا التقييم نهائياً؟ سيتم إعادة حساب متوسط تقييم الصنايعي تلقائياً.
              </span>
              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setConfirmDelete(false)}
                  disabled={isProcessing}
                  className="min-h-10 text-xs px-3 flex-1 sm:flex-initial"
                >
                  تراجع
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => onDelete(review.id)}
                  isLoading={isProcessing}
                  loadingText="جاري الحذف..."
                  className="min-h-10 text-xs px-3 flex-1 sm:flex-initial"
                >
                  تأكيد الحذف
                </Button>
              </div>
            </div>
          )}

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
              {!confirmDelete && (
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
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <Button type="button" variant="secondary" onClick={handleSaveNote} isLoading={isProcessing} loadingText="جاري الحفظ..." icon={<Save className="size-4" />} className="min-h-11 text-sm">
                حفظ الملاحظة
              </Button>
              <Button
                type="button"
                variant={review.status === "published" ? "danger" : "action"}
                onClick={handleToggle}
                isLoading={isProcessing}
                loadingText="جاري التنفيذ..."
                icon={review.status === "published" ? <EyeOff className="size-4" /> : <CheckCircle2 className="size-4" />}
                className="min-h-11 text-sm"
              >
                {review.status === "published" ? "إخفاء التقييم" : "إعادة نشر التقييم"}
              </Button>
            </div>
          </div>
        </div>
      }
    >
      <div className="space-y-4 max-h-[68vh] overflow-y-auto px-1">
        {modalError && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger bg-danger/15 p-3 text-xs font-bold text-danger">
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{modalError}</span>
          </div>
        )}
        <div className="bg-elevated border border-border-strong rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={cn(
                      "size-4 shrink-0",
                      star <= review.rating
                        ? "text-warning fill-warning"
                        : "text-muted-foreground/30"
                    )}
                    aria-hidden="true"
                  />
                ))}
                <span dir="ltr" className="text-sm font-bold text-foreground tabular-nums ms-1">
                  {review.rating}/5
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <Wrench className="size-4 text-accent shrink-0" aria-hidden="true" />
                <span>{review.technician_name}</span>
              </div>
            </div>

            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shrink-0",
                statusMeta.badgeClass
              )}
            >
              {statusMeta.label}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5 flex-wrap">
              <User className="size-3.5 shrink-0" aria-hidden="true" />
              <span>المقيّم:</span>
              <span className="font-bold text-foreground">{review.reviewer_name}</span>
              {review.reviewer_is_banned && (
                <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-danger/15 text-danger">
                  محظور
                </span>
              )}
            </div>
            {review.reviewer_email && (
              <div className="sm:text-end">
                <span dir="ltr" className="tabular-nums font-mono text-foreground">
                  {review.reviewer_email}
                </span>
              </div>
            )}
            <div>
              تاريخ التقييم:{" "}
              <span dir="ltr" className="font-mono tabular-nums text-foreground">
                {formatReviewDate(review.created_at)}
              </span>
            </div>
            <div className="sm:text-end">
              آخر تحديث:{" "}
              <span dir="ltr" className="font-mono tabular-nums text-foreground">
                {formatReviewDate(review.updated_at)}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-foreground">نص التقييم</p>
          <div className="bg-card border border-border rounded-xl p-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words">
            {review.comment?.trim() || "لا يوجد تعليق مكتوب (تقييم بالنجوم فقط)."}
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <Textarea
            label="سبب الإخفاء (يُحفظ عند إخفاء التقييم)"
            value={hiddenReason}
            onChange={(e) => {
              setHiddenReason(e.target.value);
              if (formError) setFormError(null);
              if (modalError && onClearError) onClearError();
            }}
            rows={2}
            maxLength={500}
            disabled={isProcessing}
            placeholder="مثال: تعليق غير لائق أو مخالف لشروط المنصة (اختياري)..."
          />

          <Textarea
            label="ملاحظة إدارية (داخلية)"
            value={adminNote}
            onChange={(e) => {
              setAdminNote(e.target.value);
              if (formError) setFormError(null);
              if (modalError && onClearError) onClearError();
            }}
            rows={2}
            maxLength={500}
            disabled={isProcessing}
            placeholder="ملاحظة داخلية للإدارة حول هذا التقييم (بحد أقصى 500 حرف)..."
            error={formError ?? undefined}
          />
        </div>
      </div>
    </Modal>
  );
};
