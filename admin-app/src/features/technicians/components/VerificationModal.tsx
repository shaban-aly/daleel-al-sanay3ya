"use client";

import * as React from "react";
import { Modal, Button } from "@/components/ui";
import { ShieldCheck, CheckCircle2, XCircle, AlertCircle, X } from "lucide-react";
import { IdCardPreviewPanel } from "./IdCardPreviewPanel";
import { RejectionForm } from "./RejectionForm";
import { VerificationSummaryCard } from "./VerificationSummaryCard";
import type { TechnicianListItem } from "../types";
import { getSignedIdCardUrlAction } from "../actions";

export interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  technician: TechnicianListItem | null;
  onApprove: (tech: TechnicianListItem) => Promise<unknown>;
  onReject: (tech: TechnicianListItem, reason: string) => Promise<unknown>;
  onToggleVerified: (tech: TechnicianListItem) => Promise<void>;
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
}

export const VerificationModal: React.FC<VerificationModalProps> = ({
  isOpen,
  onClose,
  technician,
  onApprove,
  onReject,
  onToggleVerified,
  isProcessing,
  modalError,
  onClearError,
}) => {
  const [fetchResult, setFetchResult] = React.useState<{
    key: string;
    url: string | null;
    error: string | null;
  } | null>(null);
  const [isRejectFormOpen, setIsRejectFormOpen] = React.useState(false);
  const [retryNonce, setRetryNonce] = React.useState(0);

  const idCardKey =
    isOpen && technician?.id_card_path
      ? `${technician.id}:${technician.id_card_path}:${retryNonce}`
      : null;
  const resetKey = isOpen && technician ? technician.id : null;
  const [prevResetKey, setPrevResetKey] = React.useState<string | null>(null);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setIsRejectFormOpen(false);
    setFetchResult(null);
    setRetryNonce(0);
  }

  const isCurrentImage = Boolean(idCardKey && fetchResult?.key === idCardKey);
  const imageUrl = isCurrentImage ? (fetchResult?.url ?? null) : null;
  const imageError = isCurrentImage ? (fetchResult?.error ?? null) : null;
  const isLoadingImage = Boolean(idCardKey && !isCurrentImage);

  // جلب رابط صورة البطاقة الموقع عند فتح النافذة أو عند إعادة المحاولة
  React.useEffect(() => {
    if (!idCardKey || !technician?.id_card_path) return;

    let isMounted = true;
    getSignedIdCardUrlAction(technician.id_card_path)
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          setFetchResult({ key: idCardKey, url: res.data, error: null });
        } else {
          setFetchResult({
            key: idCardKey,
            url: null,
            error: (!res.success ? res.error : null) || "تعذر تحميل صورة البطاقة",
          });
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setFetchResult({
          key: idCardKey,
          url: null,
          error: "حدث خطأ في تحميل صورة البطاقة",
        });
      });

    return () => {
      isMounted = false;
    };
  }, [idCardKey, technician?.id_card_path]);

  if (!technician) return null;

  const isApproved = technician.verification_status === "approved";
  const hasIdCard = Boolean(technician.id_card_path);

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      closeOnBackdropClick={false}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>فحص بطاقة الرقم القومي والتوثيق</span>
        </div>
      }
      description={`مراجعة مستندات الصنايعي: ${technician.full_name}`}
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
          {!isRejectFormOpen && (
            <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 w-full sm:w-auto flex-wrap">
              <Button
                type="button"
                variant="danger"
                onClick={() => setIsRejectFormOpen(true)}
                disabled={isProcessing}
                className="w-full sm:w-auto"
                icon={<XCircle className="size-4 shrink-0" aria-hidden="true" />}
              >
                {isApproved ? "إلغاء التوثيق والرفض" : "رفض مع تحديد السبب"}
              </Button>
              <Button
                type="button"
                variant="action"
                onClick={() => onApprove(technician)}
                isLoading={isProcessing}
                loadingText="جاري الاعتماد…"
                className="w-full sm:w-auto"
                icon={<CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />}
              >
                {isApproved ? (
                  "تحديث الاعتماد"
                ) : (
                  <>
                    قبول واعتماد (<span dir="ltr" className="tabular-nums">30</span> يوم تجريبي)
                  </>
                )}
              </Button>
            </div>
          )}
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
              <AlertCircle className="size-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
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

        <VerificationSummaryCard
          technician={technician}
          onToggleVerified={onToggleVerified}
          isProcessing={isProcessing}
        />

        {technician.verification_status === "rejected" && technician.rejection_reason && (
          <div className="bg-elevated border border-danger/40 rounded-xl p-3 text-xs flex items-start gap-2.5">
            <AlertCircle className="size-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-foreground block mb-0.5">سبب الرفض الحالي:</strong>
              <p className="text-foreground leading-relaxed">{technician.rejection_reason}</p>
            </div>
          </div>
        )}

        <IdCardPreviewPanel
          fullName={technician.full_name}
          hasIdCard={hasIdCard}
          isLoadingImage={isLoadingImage}
          imageUrl={imageUrl}
          imageError={imageError}
          onRetry={() => setRetryNonce((n) => n + 1)}
        />

        {isRejectFormOpen && (
          <RejectionForm
            onCancel={() => setIsRejectFormOpen(false)}
            onConfirm={async (reason) => {
              await onReject(technician, reason);
            }}
            isProcessing={isProcessing}
          />
        )}
      </div>
    </Modal>
  );
};
