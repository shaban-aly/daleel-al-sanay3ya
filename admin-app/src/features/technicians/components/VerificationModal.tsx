"use client";

import * as React from "react";
import { Modal, Button, Badge } from "@/components/ui";
import {
  ShieldCheck, BadgeCheck, CheckCircle2, XCircle, AlertCircle, Phone, MessageSquare, X,
} from "lucide-react";
import { IdCardPreviewPanel } from "./IdCardPreviewPanel";
import { RejectionForm } from "./RejectionForm";
import type { TechnicianListItem } from "../types";
import { getSignedIdCardUrlAction } from "../actions";
import { formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";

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

  const idCardKey =
    isOpen && technician?.id_card_path
      ? `${technician.id}:${technician.id_card_path}`
      : null;
  const resetKey = isOpen && technician ? technician.id : null;
  const [prevResetKey, setPrevResetKey] = React.useState<string | null>(null);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setIsRejectFormOpen(false);
    setFetchResult(null);
  }

  const isCurrentImage = Boolean(idCardKey && fetchResult?.key === idCardKey);
  const imageUrl = isCurrentImage ? (fetchResult?.url ?? null) : null;
  const imageError = isCurrentImage ? (fetchResult?.error ?? null) : null;
  const isLoadingImage = Boolean(idCardKey && !isCurrentImage);

  // جلب رابط صورة البطاقة الموقع عند فتح النافذة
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
  const isAdminManaged = technician.user_id === null;
  const hasIdCard = Boolean(technician.id_card_path);
  const telUrl = formatTelUrl(technician.phone);
  const whatsappUrl = formatEgyptianWhatsAppUrl(technician.whatsapp);

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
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
          <Button type="button" variant="secondary" onClick={onClose} disabled={isProcessing} className="w-full sm:w-auto">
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
                {isApproved ? "تحديث الاعتماد" : (<>قبول واعتماد (<span dir="ltr" className="tabular-nums">30</span> يوم تجريبي)</>)}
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
        {/* بيانات الصنايعي الأساسية */}
        <div className="bg-card border border-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-muted-foreground block mb-0.5">الاسم والمهنة:</span>
            <div className="font-bold text-sm text-foreground flex items-center gap-2 flex-wrap">
              <span>{technician.full_name}</span>
              <span className="text-xs font-normal text-muted-foreground">
                ({technician.category_name} — {technician.area_name})
              </span>
            </div>
          </div>

          <div>
            <span className="text-muted-foreground block mb-0.5">الحالة ونوع الحساب:</span>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={technician.verification_status}>
                {technician.verification_status === "approved" ? "حساب معتمد" : undefined}
              </Badge>
              {technician.is_verified && (
                <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold bg-accent text-on-accent">
                  <BadgeCheck className="size-3 shrink-0" aria-hidden="true" />
                  <span>موثق</span>
                </span>
              )}
              {isAdminManaged && (
                <span className="bg-accent/15 text-accent border border-accent/20 px-2 py-0.5 rounded-full text-[11px] font-bold">
                  مُضاف من الإدارة
                </span>
              )}
              {!technician.is_active && (
                <span className="bg-elevated text-muted-foreground border border-border-strong px-2 py-0.5 rounded-full text-[11px] font-bold">
                  حساب معطل
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onToggleVerified(technician)}
              disabled={isProcessing}
              className={`mt-2 min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                technician.is_verified
                  ? "bg-elevated border-border text-foreground hover:border-danger"
                  : "bg-accent/15 border-accent/40 text-foreground hover:bg-accent/25"
              }`}
            >
              <BadgeCheck
                className={`size-3.5 shrink-0 ${technician.is_verified ? "text-muted-foreground" : "text-accent"}`}
                aria-hidden="true"
              />
              <span>{technician.is_verified ? "إزالة شارة موثق" : "منح شارة موثق يدوياً"}</span>
            </button>
          </div>

          <div>
            <span className="text-muted-foreground block mb-0.5">رقم الهاتف:</span>
            {telUrl ? (
              <a href={telUrl} className="font-mono tabular-nums text-foreground font-medium flex items-center gap-1 hover:text-accent" dir="ltr">
                <Phone className="size-3.5 text-accent shrink-0" aria-hidden="true" />
                <span>{technician.phone}</span>
              </a>
            ) : (
              <span className="font-mono tabular-nums text-muted-foreground font-medium flex items-center gap-1" dir="ltr">
                <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{technician.phone || "غير متوفر"}</span>
              </span>
            )}
          </div>

          <div>
            <span className="text-muted-foreground block mb-0.5">رقم الواتساب:</span>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono tabular-nums text-foreground font-medium flex items-center gap-1 underline decoration-action hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded w-fit"
                dir="ltr"
              >
                <MessageSquare className="size-3.5 text-action shrink-0" aria-hidden="true" />
                <span>{technician.whatsapp}</span>
              </a>
            ) : (
              <span className="font-mono tabular-nums text-muted-foreground font-medium flex items-center gap-1" dir="ltr">
                <MessageSquare className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{technician.whatsapp || "غير متوفر"}</span>
              </span>
            )}
          </div>
        </div>

        {/* سبب الرفض إن وجد */}
        {technician.verification_status === "rejected" && technician.rejection_reason && (
          <div className="bg-elevated border border-danger/40 rounded-xl p-3 text-xs flex items-start gap-2.5">
            <AlertCircle className="size-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-foreground block mb-0.5">سبب الرفض الحالي:</strong>
              <p className="text-foreground leading-relaxed">{technician.rejection_reason}</p>
            </div>
          </div>
        )}

        {/* صندوق صورة البطاقة أو رسالة التوثيق الإداري */}
        <IdCardPreviewPanel fullName={technician.full_name} hasIdCard={hasIdCard} isLoadingImage={isLoadingImage} imageUrl={imageUrl} imageError={imageError} />

        {/* نموذج إدخال سبب الرفض المنفصل */}
        {isRejectFormOpen && (
          <RejectionForm
            onCancel={() => setIsRejectFormOpen(false)}
            onConfirm={async (reason) => { await onReject(technician, reason); }}
            isProcessing={isProcessing}
          />
        )}
      </div>
    </Modal>
  );
};
