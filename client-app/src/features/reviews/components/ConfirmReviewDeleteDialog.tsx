"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui";

export interface ConfirmReviewDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting: boolean;
  targetLabel?: string;
}

export function ConfirmReviewDeleteDialog({
  open,
  onOpenChange,
  onConfirm,
  isDeleting,
  targetLabel,
}: ConfirmReviewDeleteDialogProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isDeleting) {
          onOpenChange(nextOpen);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed start-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 [[dir=rtl]_&]:translate-x-1/2 w-[calc(100%-2rem)] max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--card-shadow)] focus:outline-none space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
                <AlertTriangle className="size-5" aria-hidden="true" />
              </div>
              <Dialog.Title className="text-base sm:text-lg font-bold text-foreground">
                تأكيد حذف التقييم
              </Dialog.Title>
            </div>

            <Dialog.Close asChild>
              <button
                type="button"
                disabled={isDeleting}
                aria-label="إغلاق"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground cursor-pointer disabled:opacity-50"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="text-xs sm:text-sm text-muted-foreground leading-relaxed break-words">
            {targetLabel
              ? `هل أنت متأكد من حذف تقييمك لـ «${targetLabel}»؟ لا يمكن التراجع عن هذا الإجراء بعد التنفيذ.`
              : "هل أنت متأكد من حذف تقييمك لهذا الصنايعي؟ لا يمكن التراجع عن هذا الإجراء بعد التنفيذ."}
          </Dialog.Description>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <Button
              type="button"
              variant="secondary"
              disabled={isDeleting}
              onClick={() => onOpenChange(false)}
              className="min-h-11 px-4 text-sm"
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={onConfirm}
              isLoading={isDeleting}
              loadingText="جاري الحذف..."
              icon={<Trash2 className="size-4" />}
              className="min-h-11 px-4 text-sm"
            >
              تأكيد الحذف
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
