"use client";

import * as React from "react";
import { Button } from "@/components/ui";
import { XCircle } from "lucide-react";

export interface RejectionFormProps {
  onCancel: () => void;
  onConfirm: (reason: string) => Promise<void>;
  isProcessing: boolean;
}

const COMMON_REJECTION_REASONS = [
  "صورة البطاقة غير واضحة أو مقطوعة الأطراف",
  "الاسم في البطاقة لا يطابق الاسم المسجل في الحساب",
  "صورة البطاقة منتهية الصلاحية أو غير رسمية",
  "الصورة المرفوعة ليست بطاقة رقم قومي",
];

export const RejectionForm: React.FC<RejectionFormProps> = ({
  onCancel,
  onConfirm,
  isProcessing,
}) => {
  const [rejectionReason, setRejectionReason] = React.useState("");

  const handleConfirm = async () => {
    if (!rejectionReason.trim()) return;
    await onConfirm(rejectionReason.trim());
  };

  return (
    <div className="bg-card border border-border-strong rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-border">
        <span className="text-xs font-bold text-danger flex items-center gap-1.5">
          <XCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>يرجى توضيح سبب الرفض للصنايعي:</span>
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          إلغاء الرفض
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {COMMON_REJECTION_REASONS.map((reason) => (
          <button
            key={reason}
            type="button"
            onClick={() => setRejectionReason(reason)}
            className="text-[11px] bg-elevated hover:bg-popover border border-border text-foreground px-2.5 py-1 rounded-lg transition-colors cursor-pointer text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {reason}
          </button>
        ))}
      </div>

      <textarea
        id="rejection-reason"
        aria-label="سبب الرفض"
        value={rejectionReason}
        onChange={(e) => setRejectionReason(e.target.value)}
        placeholder="اكتب سبب الرفض هنا بوضوح ليتمكن الصنايعي من معالجته…"
        rows={3}
        className="w-full text-xs p-3 rounded-xl bg-elevated border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent placeholder:text-muted-foreground resize-none"
        disabled={isProcessing}
      />

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={isProcessing}
          className="text-xs min-h-11 px-4"
        >
          تراجع
        </Button>
        <Button
          type="button"
          variant="danger"
          onClick={handleConfirm}
          isLoading={isProcessing}
          loadingText="جاري الرفض…"
          disabled={!rejectionReason.trim()}
          className="text-xs min-h-11 px-4"
        >
          تأكيد الرفض وإشعار الصنايعي
        </Button>
      </div>
    </div>
  );
};
