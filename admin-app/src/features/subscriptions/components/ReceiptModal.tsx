"use client";

import * as React from "react";
import { Modal, Button, Badge, Textarea } from "@/components/ui";
import {
  Receipt,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
  Loader2,
} from "lucide-react";
import type { SubscriptionRequestItem } from "../types";
import { getSignedReceiptUrlAction } from "../actions";

export interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: SubscriptionRequestItem | null;
  onApprove: (
    req: SubscriptionRequestItem,
    days: number,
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
  const [fetchResult, setFetchResult] = React.useState<{
    key: string;
    url: string | null;
    error: string | null;
  } | null>(null);

  const [adminNote, setAdminNote] = React.useState("");
  const [rejectError, setRejectError] = React.useState<string | null>(null);
  const [pendingAction, setPendingAction] = React.useState<"approve" | "reject" | null>(null);

  const receiptKey =
    isOpen && request?.receipt_path
      ? `${request.id}:${request.receipt_path}`
      : null;
  const resetKey = isOpen && request ? request.id : null;
  const [prevResetKey, setPrevResetKey] = React.useState<string | null>(null);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setAdminNote("");
    setRejectError(null);
    setPendingAction(null);
  }

  const isCurrentImage = Boolean(receiptKey && fetchResult?.key === receiptKey);
  const imageUrl = isCurrentImage ? (fetchResult?.url ?? null) : null;
  const imageError = isCurrentImage ? (fetchResult?.error ?? null) : null;
  const isLoadingImage = Boolean(receiptKey && !isCurrentImage);

  // جلب رابط صورة الإيصال المؤقت والموقع عند فتح النافذة
  React.useEffect(() => {
    if (!receiptKey || !request?.receipt_path) return;

    let isMounted = true;
    getSignedReceiptUrlAction(request.receipt_path)
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          setFetchResult({ key: receiptKey, url: res.data, error: null });
        } else {
          setFetchResult({
            key: receiptKey,
            url: null,
            error: (!res.success ? res.error : null) || "تعذر تحميل صورة الإيصال",
          });
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setFetchResult({
          key: receiptKey,
          url: null,
          error: "حدث خطأ أثناء تحميل صورة الإيصال",
        });
      });

    return () => {
      isMounted = false;
    };
  }, [receiptKey, request?.receipt_path]);

  if (!request) return null;

  const isPending = request.status === "pending";

  const handleApprove = async () => {
    setRejectError(null);
    setPendingAction("approve");
    try {
      await onApprove(request, 30, adminNote.trim() || undefined);
    } finally {
      setPendingAction(null);
    }
  };

  const handleReject = async () => {
    if (!adminNote.trim()) {
      setRejectError("يجب كتابة سبب الرفض لتوضيحه للصنايعي");
      return;
    }
    setRejectError(null);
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
                قبول وتمديد 30 يوم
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
            className="p-3 rounded-xl border bg-danger/10 border-danger/30 text-danger text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{modalError}</span>
          </div>
        )}

        {/* بيانات مختصرة للصنايعي */}
        <div className="bg-elevated border border-border-strong rounded-xl p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="min-w-0">
              <span className="font-bold text-foreground text-sm">
                {request.technician_name}
              </span>
              <span className="text-muted-foreground ms-2">
                ({request.category_name} — {request.area_name})
              </span>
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
            <span>الهاتف: <span dir="ltr" className="font-semibold text-foreground tabular-nums">{request.technician_phone}</span></span>
            {request.subscription_ends_at && (
              <span>نهاية الاشتراك الحالي: <span dir="ltr" className="font-semibold text-foreground tabular-nums">{request.subscription_ends_at.slice(0, 10)}</span></span>
            )}
          </div>

          {request.note && (
            <div className="bg-card border border-border p-2 rounded-lg text-foreground mt-1">
              <span className="font-bold text-muted-foreground">ملاحظة الصنايعي المرفقة: </span>
              {request.note}
            </div>
          )}
        </div>

        {/* عرض صورة الإيصال */}
        <div className="relative border-2 border-dashed border-border-strong rounded-xl bg-elevated/40 min-h-56 flex flex-col items-center justify-center p-3 overflow-hidden">
          {isLoadingImage && (
            <div className="flex flex-col items-center gap-2 text-muted-foreground py-8">
              <Loader2 className="size-8 animate-spin text-accent" aria-hidden="true" />
              <p className="text-xs">جاري تحميل صورة الإيصال بأمان...</p>
            </div>
          )}

          {imageError && !isLoadingImage && (
            <div className="flex flex-col items-center gap-2 text-danger py-6 text-center">
              <AlertCircle className="size-8" aria-hidden="true" />
              <p className="text-xs font-bold">{imageError}</p>
            </div>
          )}

          {imageUrl && !isLoadingImage && (
            <div className="space-y-2 w-full flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="إيصال السداد"
                className="max-h-72 w-auto max-w-full rounded-lg object-contain border border-border shadow-xs"
              />
              <a
                href={imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline pt-1"
              >
                <span>فتح الصورة بالحجم الكامل في نافذة جديدة</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        {/* حقل ملاحظة الأدمن إذا كان الطلب قيد المراجعة */}
        {isPending ? (
          <div className="pt-1 min-w-0">
            <Textarea
              id="admin-receipt-note"
              label="ملاحظة الإدارة (إلزامية في حالة الرفض، واختيارية للقبول):"
              value={adminNote}
              onChange={(e) => {
                setAdminNote(e.target.value);
                if (rejectError) setRejectError(null);
                if (modalError) onClearError?.();
              }}
              rows={2}
              placeholder="مثال: تم التأكد من التحويل بنجاح، أو: صورة الإيصال غير واضحة..."
              error={rejectError || undefined}
            />
          </div>
        ) : (
          request.admin_note && (
            <div className="bg-elevated border border-border p-3 rounded-xl text-xs space-y-1">
              <span className="font-bold text-foreground">ملاحظة المراجعة السابقة: </span>
              <p className="text-muted-foreground">{request.admin_note}</p>
            </div>
          )
        )}
      </div>
    </Modal>
  );
};
