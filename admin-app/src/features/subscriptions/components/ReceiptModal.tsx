"use client";

import * as React from "react";
import Link from "next/link";
import { Modal, Button, Badge, Textarea } from "@/components/ui";
import {
  Receipt,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { formatAdminDate } from "@/lib/utils";
import type { SubscriptionRequestItem } from "../types";
import { ReceiptPlanSummary } from "./ReceiptPlanSummary";
import { ReceiptImagePreview } from "./ReceiptImagePreview";

export interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: SubscriptionRequestItem | null;
  onApprove: (
    req: SubscriptionRequestItem,
    days: number | null,
    adminNote?: string
  ) => Promise<void>;
  onReject: (req: SubscriptionRequestItem, adminNote: string) => Promise<void>;
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  request,
  onApprove,
  onReject,
  isProcessing,
  modalError,
  onClearError,
}) => {
  const [adminNote, setAdminNote] = React.useState("");
  const [overrideDays, setOverrideDays] = React.useState<number | null>(null);
  const [noteError, setNoteError] = React.useState<string | null>(null);
  const [retryCount, setRetryCount] = React.useState(0);
  const [pendingAction, setPendingAction] = React.useState<
    "approve" | "reject" | null
  >(null);

  const resetKey = isOpen && request ? request.id : null;
  const [prevResetKey, setPrevResetKey] = React.useState<string | null>(null);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setAdminNote("");
    setOverrideDays(null);
    setNoteError(null);
    setRetryCount(0);
    setPendingAction(null);
  }

  if (!request) return null;

  const isPending = request.status === "pending";
  const effectiveDays = overrideDays ?? request.requested_days ?? 30;
  const isOverriding =
    overrideDays !== null && overrideDays !== request.requested_days;

  const handleApprove = async () => {
    if (isOverriding && !adminNote.trim()) {
      setNoteError(
        "يجب كتابة ملاحظة الإدارة عند تعديل مدة الاشتراك عن الباقة المطلوبة"
      );
      return;
    }
    setNoteError(null);
    setPendingAction("approve");
    try {
      await onApprove(request, overrideDays, adminNote.trim() || undefined);
    } finally {
      setPendingAction(null);
    }
  };

  const handleReject = async () => {
    if (!adminNote.trim()) {
      setNoteError("يجب كتابة سبب الرفض لتوضيحه للصنايعي");
      return;
    }
    setNoteError(null);
    setPendingAction("reject");
    try {
      await onReject(request, adminNote.trim());
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      closeOnBackdropClick={false}
      maxWidth="xl"
      title={
        <div className="flex items-center gap-2">
          <Receipt className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>معاينة إيصال تجديد الاشتراك</span>
        </div>
      }
      description={`مراجعة إيصال السداد للصنايعي: ${request.technician_name}`}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isProcessing}
            className="w-full sm:w-auto"
          >
            إغلاق
          </Button>

          {isPending && (
            <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <Button
                type="button"
                variant="danger"
                onClick={handleReject}
                disabled={isProcessing}
                isLoading={pendingAction === "reject"}
                loadingText="جاري الرفض..."
                icon={<XCircle className="size-4" aria-hidden="true" />}
                className="w-full sm:w-auto"
              >
                رفض الطلب
              </Button>

              <Button
                type="button"
                variant="action"
                onClick={handleApprove}
                disabled={isProcessing}
                isLoading={pendingAction === "approve"}
                loadingText="جاري القبول..."
                icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
                className="w-full sm:w-auto"
              >
                قبول وتمديد{" "}
                <span dir="ltr" className="tabular-nums">
                  {effectiveDays}
                </span>{" "}
                يوم
              </Button>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-4 min-w-0">
        {modalError && (
          <div
            role="alert"
            className="p-3 rounded-xl border bg-danger/10 border-danger/30 text-foreground text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle className="size-4 text-danger shrink-0" aria-hidden="true" />
            <span>{modalError}</span>
          </div>
        )}

        <div className="bg-elevated border border-border-strong rounded-xl p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="min-w-0 flex items-center flex-wrap gap-2">
              <span className="font-bold text-foreground text-sm">
                {request.technician_name}
              </span>
              <span className="text-muted-foreground">
                ({request.category_name} — {request.area_name})
              </span>
              <Link
                href={`/technicians?modal=edit&id=${request.technician_id}`}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
              >
                <span>ملف الصنايعي</span>
                <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
              </Link>
            </div>
            {request.status === "pending" && (
              <Badge variant="pending">قيد المراجعة</Badge>
            )}
            {request.status === "approved" && (
              <Badge variant="approved">تم القبول</Badge>
            )}
            {request.status === "rejected" && (
              <Badge variant="rejected">مرفوض</Badge>
            )}
          </div>

          <div className="flex items-center gap-4 text-muted-foreground flex-wrap pt-1 border-t border-border">
            <span>
              الهاتف:{" "}
              <span dir="ltr" className="font-semibold text-foreground tabular-nums">
                {request.technician_phone}
              </span>
            </span>
            {request.subscription_ends_at && (
              <span>
                نهاية الاشتراك الحالي:{" "}
                <span dir="ltr" className="font-semibold text-foreground tabular-nums">
                  {request.subscription_ends_at.slice(0, 10)}
                </span>
              </span>
            )}
            {request.status !== "pending" && request.reviewed_at && (
              <span>
                تاريخ المراجعة:{" "}
                <span dir="ltr" className="font-semibold text-foreground tabular-nums">
                  {formatAdminDate(request.reviewed_at)}
                </span>
              </span>
            )}
          </div>

          {request.note && (
            <div className="bg-card border border-border p-2 rounded-lg text-foreground mt-1">
              <span className="font-bold text-muted-foreground">
                ملاحظة الصنايعي المرفقة:{" "}
              </span>
              {request.note}
            </div>
          )}
        </div>

        <ReceiptPlanSummary
          planCode={request.plan_code}
          requestedDays={request.requested_days}
          expectedAmountEgp={request.expected_amount_egp}
          isPending={isPending}
          selectedDays={overrideDays}
          onSelectDays={(days) => {
            setOverrideDays(days);
            if (noteError) setNoteError(null);
            if (modalError) onClearError?.();
          }}
          disabled={isProcessing}
        />

        {isOpen && request.receipt_path && (
          <ReceiptImagePreview
            requestId={request.id}
            receiptPath={request.receipt_path}
            retryCount={retryCount}
            onRetry={() => setRetryCount((c) => c + 1)}
          />
        )}

        {isPending ? (
          <div className="pt-1 min-w-0">
            <Textarea
              id="admin-receipt-note"
              label={
                isOverriding
                  ? "ملاحظة الإدارة (إلزامية لتعديل المدة عن الباقة):"
                  : "ملاحظة الإدارة (إلزامية عند الرفض أو تعديل المدة):"
              }
              value={adminNote}
              onChange={(e) => {
                setAdminNote(e.target.value);
                if (noteError) setNoteError(null);
                if (modalError) onClearError?.();
              }}
              rows={2}
              placeholder="مثال: تم التأكد من التحويل، أو: تعديل المدة لمطابقة المبلغ المحول..."
              error={noteError || undefined}
            />
          </div>
        ) : (
          request.admin_note && (
            <div className="bg-elevated border border-border p-3 rounded-xl text-xs space-y-1">
              <span className="font-bold text-foreground">
                ملاحظة المراجعة السابقة:{" "}
              </span>
              <p className="text-muted-foreground">{request.admin_note}</p>
            </div>
          )
        )}
      </div>
    </Modal>
  );
};
