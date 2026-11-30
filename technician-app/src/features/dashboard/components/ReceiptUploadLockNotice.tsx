import Link from "next/link";
import { AlertCircle, ArrowLeft, Clock } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatEgyptianWhatsAppUrl } from "@/lib/utils";
import type { VerificationStatus } from "../types";

export interface ReceiptUploadLockNoticeProps {
  verificationStatus: VerificationStatus;
  isActive: boolean;
  hasPendingRequest: boolean;
  technicianName?: string;
}

export function ReceiptUploadLockNotice({
  verificationStatus,
  isActive,
  hasPendingRequest,
  technicianName,
}: ReceiptUploadLockNoticeProps) {
  if (verificationStatus === "rejected") {
    return (
      <div
        role="status"
        className="flex flex-col gap-3 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm font-semibold text-foreground text-start"
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle
            className="size-5 shrink-0 mt-0.5 text-danger-text"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p>رفع الإيصال غير متاح قبل اعتماد البطاقة</p>
            <p className="text-xs font-normal text-muted-foreground leading-relaxed">
              تم رفض صورة البطاقة السابقة. يرجى إعادة رفع صورة البطاقة من تبويب «نظرة عامة» أولاً، وبمجرد الاعتماد ستحصل على فترة تجريبية مجانية لمدة{" "}
              <span dir="ltr" className="tabular-nums font-semibold">30</span> يوماً.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard"
          scroll={false}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <span>إعادة رفع البطاقة من نظرة عامة</span>
          <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (verificationStatus !== "approved") {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm font-semibold text-foreground text-start"
      >
        <Clock
          className="size-5 shrink-0 mt-0.5 text-warning-text"
          strokeWidth={2}
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p>حسابك قيد المراجعة — لا حاجة للدفع الآن</p>
          <p className="text-xs font-normal text-muted-foreground leading-relaxed">
            تتم مراجعة صورة البطاقة حالياً، وبمجرد اعتمادها ستحصل تلقائياً على فترة تجريبية مجانية لمدة{" "}
            <span dir="ltr" className="tabular-nums font-semibold">30</span> يوماً قبل إتاحة رفع إيصالات التجديد.
          </p>
        </div>
      </div>
    );
  }

  if (!isActive) {
    const supportWhatsappUrl = formatEgyptianWhatsAppUrl(
      ADMIN_WHATSAPP_NUMBER,
      technicianName
        ? `السلام عليكم، أنا الصنايعي ${technicianName} وحسابي موقوف مؤقتاً وأحتاج توضيحاً لإعادة التفعيل.`
        : "السلام عليكم، حسابي موقوف مؤقتاً في بوابة الصنايعية وأحتاج توضيحاً لإعادة التفعيل."
    );

    return (
      <div
        role="status"
        className="flex flex-col gap-3 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm font-semibold text-foreground text-start"
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle
            className="size-5 shrink-0 mt-0.5 text-danger-text"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p>رفع إيصال التجديد مقفل لأن الحساب موقوف مؤقتاً</p>
            <p className="text-xs font-normal text-muted-foreground leading-relaxed">
              حسابك موقوف مؤقتاً من الإدارة ولا يمكن إرسال طلبات تجديد حالياً. يرجى التواصل مع إدارة المنصة عبر واتساب لمعرفة السبب وإعادة التفعيل.
            </p>
          </div>
        </div>
        {supportWhatsappUrl && (
          <a
            href={supportWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <WhatsAppIcon className="size-4 text-action-text" />
            <span>التواصل مع واتساب الإدارة</span>
          </a>
        )}
      </div>
    );
  }

  if (hasPendingRequest) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm font-semibold text-foreground text-start"
      >
        <Clock
          className="size-5 shrink-0 mt-0.5 text-warning-text"
          strokeWidth={2}
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p>لديك طلب تجديد قيد المراجعة حالياً</p>
          <p className="text-xs font-normal text-muted-foreground leading-relaxed">
            تقوم الإدارة بمراجعة الإيصال المرسل وتمديد الاشتراك. لا يمكن رفع إيصال جديد حتى البت في الطلب الحالي.
          </p>
        </div>
      </div>
    );
  }

  return null;
}
