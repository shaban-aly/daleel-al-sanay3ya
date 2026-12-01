import Link from "next/link";
import { AlertTriangle, ArrowLeft, Clock, ShieldCheck } from "lucide-react";
import { Badge, Card, WhatsAppIcon } from "@/components/ui";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatArabicFullDate, formatEgyptianWhatsAppUrl } from "@/lib/utils";
import type { TechnicianProfile, VisibilitySummary } from "../types";
import { getTechnicianStatusBadge } from "../visibility";
import { VisibilityConditionsList } from "./VisibilityConditionsList";

export interface VisibilityStatusCardProps {
  profile: TechnicianProfile;
  visibility: VisibilitySummary;
  hasPendingRequest?: boolean;
  adminWhatsapp?: string;
}

export function VisibilityStatusCard({
  profile,
  visibility,
  hasPendingRequest = false,
  adminWhatsapp = ADMIN_WHATSAPP_NUMBER,
}: VisibilityStatusCardProps) {
  const statusBadge = getTechnicianStatusBadge(profile, visibility);
  const endDateFormatted = formatArabicFullDate(profile.subscription_ends_at);
  const allPassed = visibility.conditions.every((cond) => cond.passed);
  const isCollapsible = allPassed && visibility.isPubliclyVisible;
  const isPendingReview = profile.verification_status === "pending";
  const isSuspended = !profile.is_active;
  const isPendingSubReview =
    hasPendingRequest && !visibility.isPubliclyVisible && profile.is_active;
  const isAwaitingFirstActivation =
    profile.verification_status === "approved" &&
    profile.is_active &&
    !profile.subscription_ends_at &&
    !hasPendingRequest;

  const statusBoxClass = visibility.isPubliclyVisible
    ? visibility.isExpiringSoon
      ? "border-warning/40 bg-warning/10"
      : "border-action/40 bg-action/15"
    : isPendingSubReview
    ? "border-accent/35 bg-accent/10"
    : isAwaitingFirstActivation
    ? "border-warning/40 bg-warning/10"
    : "border-border-strong bg-elevated";

  const statusHeadline = isPendingSubReview
    ? "تم استلام إيصال التحويل — طلبك قيد المراجعة"
    : visibility.headline;
  const statusDescription = isPendingSubReview
    ? "يتم مراجعة الإيصال من الإدارة وسيظهر ملفك في الدليل تلقائياً فور التأكيد."
    : visibility.description;

  const supportWhatsAppUrl = isSuspended
    ? formatEgyptianWhatsAppUrl(
        adminWhatsapp,
        `السلام عليكم، أنا الصنايعي ${profile.full_name} وحسابي موقوف مؤقتاً وأحتاج متابعة.`
      )
    : isPendingReview
    ? formatEgyptianWhatsAppUrl(
        adminWhatsapp,
        `السلام عليكم، أنا الصنايعي ${profile.full_name} وحسابي قيد المراجعة وأحتاج متابعة.`
      )
    : "";

  return (
    <Card className="p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1 text-start">
          <h2 className="text-lg font-bold text-foreground">
            حالة الظهور في الدليل العام
          </h2>
          <p className="text-xs text-muted-foreground">
            يظهر ملفك للعملاء عند تحقق الشروط الخمسة التالية
          </p>
        </div>

        <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
      </div>

      <div className={`rounded-xl border p-3.5 space-y-1.5 text-start ${statusBoxClass}`}>
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-bold text-foreground">{statusHeadline}</p>
          {visibility.daysRemaining !== null && visibility.daysRemaining > 0 && (
            <span className="shrink-0 rounded-full bg-card px-2.5 py-0.5 text-xs font-bold text-foreground border border-border">
              <span dir="ltr" className="tabular-nums">
                {visibility.daysRemaining}
              </span>{" "}
              يوم
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {statusDescription}
        </p>
        {endDateFormatted && (
          <p className="text-xs font-semibold text-foreground pt-1">
            تاريخ انتهاء الاشتراك:{" "}
            <span dir="ltr" className="tabular-nums">
              {endDateFormatted}
            </span>
          </p>
        )}
      </div>

      {profile.verification_status === "approved" &&
        (!profile.is_verified && !visibility.isPubliclyVisible ? (
          <p className="flex items-center gap-2 px-1 text-xs text-muted-foreground text-start">
            <ShieldCheck className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
            <span>شارة «موثق» غير مفعّلة بعد — تُمنح يدوياً من الإدارة</span>
          </p>
        ) : (
          <div
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold text-start ${
              profile.is_verified
                ? "border-accent/30 bg-accent/10 text-foreground"
                : "border-border bg-elevated text-muted-foreground"
            }`}
          >
            <ShieldCheck
              className={`size-4 shrink-0 ${profile.is_verified ? "text-accent-text" : "text-muted-foreground"}`}
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>
              {profile.is_verified
                ? "شارة «موثق» مفعّلة على صفحتك"
                : "شارة «موثق» غير مفعّلة بعد — تُمنح يدوياً من الإدارة"}
            </span>
          </div>
        ))}

      {isSuspended && (
        <div className="rounded-xl border border-danger/30 bg-danger/10 p-3.5 space-y-3 text-start">
          <div className="flex items-start gap-2 text-xs font-semibold text-foreground leading-relaxed">
            <AlertTriangle className="size-4 shrink-0 mt-0.5 text-danger-text" strokeWidth={2} aria-hidden="true" />
            <span>
              حسابك موقوف مؤقتاً من الإدارة ولا يظهر للعملاء حالياً. تواصل مع إدارة المنصة لمعرفة السبب وإعادة التفعيل.
            </span>
          </div>
          {supportWhatsAppUrl && (
            <a
              href={supportWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <WhatsAppIcon className="size-4 text-action-text" />
              <span>التواصل مع دعم الإدارة عبر واتساب</span>
            </a>
          )}
        </div>
      )}

      {isPendingReview && !isSuspended && (
        <div className="rounded-xl border border-accent/25 bg-accent/10 p-3.5 space-y-3 text-start">
          <div className="flex items-start gap-2 text-xs font-semibold text-foreground leading-relaxed">
            <Clock className="size-4 shrink-0 mt-0.5 text-accent-text" strokeWidth={2} aria-hidden="true" />
            <span>
              تتم مراجعة بطاقتك خلال أقل من{" "}
              <span dir="ltr" className="tabular-nums font-bold">24</span>{" "}
              ساعة — وبعد الاعتماد يمكنك اختيار الباقة وتفعيل اشتراكك.
            </span>
          </div>
          {supportWhatsAppUrl && (
            <a
              href={supportWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <WhatsAppIcon className="size-4 text-action-text" />
              <span>التواصل مع دعم الإدارة عبر واتساب</span>
            </a>
          )}
        </div>
      )}

      {visibility.isExpiringSoon && (
        <div className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-xs font-semibold text-foreground">
          <AlertTriangle className="size-4 shrink-0 text-warning-text" strokeWidth={2} aria-hidden="true" />
          <span>تنبيه: اشتراكك على وشك الانتهاء، جدد مبكراً لضمان استمرار ظهورك.</span>
        </div>
      )}

      <VisibilityConditionsList conditions={visibility.conditions} collapsible={isCollapsible} />

      {isPendingSubReview ? (
        <Link
          href="/dashboard?tab=subscription"
          scroll={false}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <span>متابعة حالة الطلب</span>
          <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </Link>
      ) : (
        visibility.actionTab &&
        visibility.actionLabel && (
          <Link
            href={`/dashboard?tab=${visibility.actionTab}`}
            scroll={false}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>{visibility.actionLabel}</span>
            <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </Link>
        )
      )}
    </Card>
  );
}
