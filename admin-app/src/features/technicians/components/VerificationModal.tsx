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
  UserCheck,
} from "lucide-react";
import { RejectionForm } from "./RejectionForm";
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
  const [isRejectFormOpen, setIsRejectFormOpen] = React.useState(false);

  // جلب رابط صورة البطاقة الموقع عند فتح النافذة
  React.useEffect(() => {
    if (!isOpen || !technician?.id_card_path) {
      setImageUrl(null);
      setImageError(null);
      setIsRejectFormOpen(false);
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
      .catch(() => {
        if (!isMounted) return;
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

  const handleConfirmReject = async (reason: string) => {
    await onReject(technician, reason);
  };

  const isApproved = technician.verification_status === "approved";
  const isAdminManaged = technician.user_id === null;
  const hasIdCard = Boolean(technician.id_card_path);
  const whatsappNumber = technician.whatsapp.startsWith("20")
    ? technician.whatsapp
    : `20${technician.whatsapp.replace(/^[0+]/, "")}`;
  const whatsappUrl = `https://wa.me/${whatsappNumber}`;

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
            <div className="flex items-center gap-2 w-full sm:w-auto">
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
                onClick={handleApprove}
                isLoading={isProcessing}
                loadingText="جاري الاعتماد…"
                className="w-full sm:w-auto"
                icon={<CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />}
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
              <Badge variant={technician.verification_status} />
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
          </div>

          <div>
            <span className="text-muted-foreground block mb-0.5">رقم الهاتف:</span>
            <a
              href={`tel:${technician.phone}`}
              className="font-mono text-foreground font-medium flex items-center gap-1 hover:text-accent"
              dir="ltr"
            >
              <Phone className="size-3.5 text-accent shrink-0" aria-hidden="true" />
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
              <MessageSquare className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{technician.whatsapp}</span>
            </a>
          </div>
        </div>

        {/* سبب الرفض إن وجد */}
        {technician.verification_status === "rejected" && technician.rejection_reason && (
          <div className="bg-elevated border border-danger/40 rounded-xl p-3 text-xs flex items-start gap-2.5">
            <AlertCircle className="size-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-danger block mb-0.5">سبب الرفض الحالي:</strong>
              <p className="text-foreground leading-relaxed">
                {technician.rejection_reason}
              </p>
            </div>
          </div>
        )}

        {/* صندوق صورة البطاقة أو رسالة التوثيق الإداري */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <FileText className="size-4 text-accent shrink-0" aria-hidden="true" />
              <span>مستند التحقق من الهوية:</span>
            </span>
            {imageUrl && (
              <a
                href={imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-accent hover:underline flex items-center gap-1"
              >
                <span>فتح بالحجم الكامل</span>
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="relative w-full min-h-[180px] max-h-[380px] bg-card border border-border rounded-xl overflow-hidden flex items-center justify-center p-4">
            {!hasIdCard ? (
              <div className="flex flex-col items-center justify-center text-center p-6 space-y-2">
                <div className="size-12 rounded-full bg-accent/15 text-accent flex items-center justify-center">
                  <UserCheck className="size-6" aria-hidden="true" />
                </div>
                <h4 className="text-sm font-bold text-foreground">
                  تم التوثيق إدارياً
                </h4>
                <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                  تم التوثيق إدارياً — لا توجد بطاقة مرفوعة لهذا الحساب
                </p>
              </div>
            ) : isLoadingImage ? (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Loader2 className="size-8 animate-spin motion-reduce:animate-none text-accent" aria-hidden="true" />
                <span className="text-xs">جاري تجهيز وتحميل صورة البطاقة بأمان...</span>
              </div>
            ) : imageError ? (
              <div className="flex flex-col items-center gap-2 text-danger p-4 text-center">
                <AlertCircle className="size-8" aria-hidden="true" />
                <span className="text-xs font-medium">{imageError}</span>
              </div>
            ) : imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={`بطاقة الرقم القومي لـ ${technician.full_name}`}
                loading="lazy"
                className="max-h-[360px] w-auto max-w-full object-contain rounded-lg shadow-xs"
              />
            ) : (
              <div className="text-xs text-muted-foreground">
                لا توجد صورة بطاقة مسجلة
              </div>
            )}
          </div>
        </div>

        {/* نموذج إدخال سبب الرفض المنفصل */}
        {isRejectFormOpen && (
          <RejectionForm
            onCancel={() => setIsRejectFormOpen(false)}
            onConfirm={handleConfirmReject}
            isProcessing={isProcessing}
          />
        )}
      </div>
    </Modal>
  );
};
