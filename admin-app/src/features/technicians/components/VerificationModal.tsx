"use client";

import * as React from "react";
import { Modal, Button, Badge } from "@/components/ui";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
  Loader2,
  Phone,
  MessageSquare,
  FileText,
} from "lucide-react";
import type { TechnicianListItem } from "../queries";
import { getSignedIdCardUrlAction } from "../actions";

export interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  technician: TechnicianListItem | null;
  onApprove: (tech: TechnicianListItem) => Promise<void>;
  onReject: (tech: TechnicianListItem, reason: string) => Promise<void>;
  isProcessing: boolean;
}

const COMMON_REJECTION_REASONS = [
  "صورة البطاقة غير واضحة أو مقطوعة الأطراف",
  "الاسم في البطاقة لا يطابق الاسم المسجل في الحساب",
  "صورة البطاقة منتهية الصلاحية أو غير رسمية",
  "الصورة المرفوعة ليست بطاقة رقم قومي",
];

export const VerificationModal: React.FC<VerificationModalProps> = ({
  isOpen,
  onClose,
  technician,
  onApprove,
  onReject,
  isProcessing,
}) => {
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [isLoadingImage, setIsLoadingImage] = React.useState(false);
  const [imageError, setImageError] = React.useState<string | null>(null);

  // حالة نموذج الرفض
  const [isRejectFormOpen, setIsRejectFormOpen] = React.useState(false);
  const [rejectionReason, setRejectionReason] = React.useState("");

  // جلب رابط صورة البطاقة الموقع عند فتح النافذة
  React.useEffect(() => {
    if (!isOpen || !technician?.id_card_path) {
      setImageUrl(null);
      setImageError(null);
      setIsRejectFormOpen(false);
      setRejectionReason("");
      return;
    }

    let isMounted = true;
    setIsLoadingImage(true);
    setImageError(null);

    getSignedIdCardUrlAction(technician.id_card_path)
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          setImageUrl(res.data);
        } else {
          setImageError(res.error || "تعذر تحميل صورة البطاقة");
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("Error loading signed ID card URL:", err);
        setImageError("حدث خطأ في تحميل صورة البطاقة");
      })
      .finally(() => {
        if (isMounted) setIsLoadingImage(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, technician?.id_card_path]);

  if (!technician) return null;

  const handleApprove = async () => {
    await onApprove(technician);
  };

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) return;
    await onReject(technician, rejectionReason.trim());
  };

  const isApproved = technician.verification_status === "approved";
  const whatsappUrl = `https://wa.me/20${technician.whatsapp.replace(/^[0+]/, "")}`;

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
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={isProcessing}
              className="w-full sm:w-auto"
            >
              إغلاق
            </Button>
          </div>

          {!isRejectFormOpen && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                variant="danger"
                onClick={() => setIsRejectFormOpen(true)}
                disabled={isProcessing}
                className="w-full sm:w-auto"
                icon={<XCircle className="size-4 shrink-0" />}
              >
                {isApproved ? "إلغاء التوثيق والرفض" : "رفض مع تحديد السبب"}
              </Button>
              <Button
                variant="action"
                onClick={handleApprove}
                isLoading={isProcessing}
                loadingText="جاري الاعتماد..."
                className="w-full sm:w-auto"
                icon={<CheckCircle2 className="size-4 shrink-0" />}
              >
                {isApproved ? "تحديث الاعتماد" : "قبول واعتماد (30 يوم تجريبي)"}
              </Button>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-4 py-1 text-sm text-foreground">
        {/* بيانات الصنايعي الأساسية */}
        <div className="bg-card border border-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-muted-foreground block mb-0.5">الاسم والمهنة:</span>
            <div className="font-bold text-sm text-foreground flex items-center gap-2">
              <span>{technician.full_name}</span>
              <span className="text-xs font-normal text-muted-foreground">
                ({technician.category_name} — {technician.area_name})
              </span>
            </div>
          </div>

          <div>
            <span className="text-muted-foreground block mb-0.5">الحالة الحالية:</span>
            <div className="flex items-center gap-2">
              <Badge variant={technician.verification_status} />
              {!technician.is_active && (
                <span className="bg-elevated text-muted-foreground border border-border-strong px-2 py-0.5 rounded-full text-[11px] font-bold">
                  حساب معطل
                </span>
              )}
            </div>
          </div>

          <div>
            <span className="text-muted-foreground block mb-0.5">رقم الهاتف:</span>
            <a
              href={`tel:${technician.phone}`}
              className="font-mono text-foreground font-medium flex items-center gap-1 hover:text-accent"
              dir="ltr"
            >
              <Phone className="size-3.5 text-accent shrink-0" />
              <span>{technician.phone}</span>
            </a>
          </div>

          <div>
            <span className="text-muted-foreground block mb-0.5">رقم الواتساب:</span>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-action font-medium flex items-center gap-1 hover:underline"
              dir="ltr"
            >
              <MessageSquare className="size-3.5 shrink-0" />
              <span>{technician.whatsapp}</span>
            </a>
          </div>
        </div>

        {/* عرض سبب الرفض إن كان مرفوضاً سابقاً */}
        {technician.verification_status === "rejected" && technician.rejection_reason && (
          <div className="bg-elevated border border-danger/40 rounded-xl p-3 text-xs flex items-start gap-2.5">
            <AlertCircle className="size-4 text-danger shrink-0 mt-0.5" />
            <div>
              <strong className="text-danger block mb-0.5">سبب الرفض الحالي:</strong>
              <p className="text-foreground leading-relaxed">
                {technician.rejection_reason}
              </p>
            </div>
          </div>
        )}

        {/* صندوق صورة البطاقة */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <FileText className="size-4 text-accent shrink-0" />
              <span>صورة وجه بطاقة الرقم القومي:</span>
            </span>
            {imageUrl && (
              <a
                href={imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-accent hover:underline flex items-center gap-1"
              >
                <span>فتح بالحجم الكامل</span>
                <ExternalLink className="size-3.5 shrink-0" />
              </a>
            )}
          </div>

          <div className="relative w-full min-h-[220px] max-h-[380px] bg-card border border-border rounded-xl overflow-hidden flex items-center justify-center p-2">
            {isLoadingImage ? (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Loader2 className="size-8 animate-spin text-accent" />
                <span className="text-xs">جاري تجهيز وتحميل صورة البطاقة بأمان...</span>
              </div>
            ) : imageError ? (
              <div className="flex flex-col items-center gap-2 text-danger p-4 text-center">
                <AlertCircle className="size-8" />
                <span className="text-xs font-medium">{imageError}</span>
              </div>
            ) : imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={`بطاقة الرقم القومي لـ ${technician.full_name}`}
                className="max-h-[360px] w-auto max-w-full object-contain rounded-lg shadow-xs"
              />
            ) : (
              <div className="text-xs text-muted-foreground">
                لا توجد صورة بطاقة مسجلة
              </div>
            )}
          </div>
        </div>

        {/* نموذج إدخال سبب الرفض (ينبثق عند الضغط على زر الرفض) */}
        {isRejectFormOpen && (
          <div className="bg-card border border-border-strong rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="text-xs font-bold text-danger flex items-center gap-1.5">
                <XCircle className="size-4 shrink-0" />
                <span>يرجى توضيح سبب الرفض للصنايعي:</span>
              </span>
              <button
                type="button"
                onClick={() => setIsRejectFormOpen(false)}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                إلغاء الرفض
              </button>
            </div>

            {/* أسباب سريعة للاختيار */}
            <div className="flex flex-wrap gap-1.5">
              {COMMON_REJECTION_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setRejectionReason(reason)}
                  className="text-[11px] bg-elevated hover:bg-popover border border-border text-foreground px-2.5 py-1 rounded-lg transition-colors cursor-pointer text-right"
                >
                  {reason}
                </button>
              ))}
            </div>

            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="اكتب سبب الرفض هنا بوضوح ليتمكن الصنايعي من معالجته..."
              rows={3}
              className="w-full text-xs p-3 rounded-xl bg-elevated border border-border text-foreground focus:outline-hidden focus:ring-2 focus:ring-accent placeholder:text-muted-foreground resize-none"
              disabled={isProcessing}
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="secondary"
                onClick={() => setIsRejectFormOpen(false)}
                disabled={isProcessing}
                className="text-xs min-h-9 px-3"
              >
                تراجع
              </Button>
              <Button
                variant="danger"
                onClick={handleConfirmReject}
                isLoading={isProcessing}
                loadingText="جاري الرفض..."
                disabled={!rejectionReason.trim()}
                className="text-xs min-h-9 px-4"
              >
                تأكيد الرفض وإشعار الصنايعي
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
