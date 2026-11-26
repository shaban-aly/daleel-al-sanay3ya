import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { formatArabicFullDate } from "@/lib/utils";
import type { TechnicianProfile, VisibilitySummary } from "../types";
import { CalendarReminderButton } from "./CalendarReminderButton";
import { RejectedIdReuploadForm } from "./RejectedIdReuploadForm";
import { ShareProfileButton } from "./ShareProfileButton";

export interface VisibilityStatusCardProps {
  profile: TechnicianProfile;
  visibility: VisibilitySummary;
  clientAppUrl: string;
}

export function VisibilityStatusCard({
  profile,
  visibility,
  clientAppUrl,
}: VisibilityStatusCardProps) {
  const statusBadgeVariant =
    profile.verification_status === "approved"
      ? visibility.isPubliclyVisible
        ? "approved"
        : visibility.daysRemaining === 0
        ? "expired"
        : "pending"
      : profile.verification_status;

  const statusBadgeLabel =
    profile.verification_status === "approved"
      ? "حساب معتمد"
      : profile.verification_status === "rejected"
      ? "مرفوض"
      : "قيد المراجعة";

  const endDateFormatted = formatArabicFullDate(profile.subscription_ends_at);

  return (
    <Card className="p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            حالة الظهور في الدليل العام
          </h2>
          <p className="text-xs text-muted-foreground">
            يظهر ملفك للعملاء عند تحقق جميع الشروط الخمسة التالية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusBadgeVariant}>{statusBadgeLabel}</Badge>
          {profile.is_verified && <Badge variant="verified">موثق</Badge>}
        </div>
      </div>

      <div
        className={`rounded-xl border p-3.5 space-y-1.5 ${
          visibility.isPubliclyVisible
            ? visibility.isExpiringSoon
              ? "border-warning/40 bg-warning/10"
              : "border-action/40 bg-action/15"
            : "border-border-strong bg-elevated"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-bold text-foreground">
            {visibility.headline}
          </p>
          {visibility.daysRemaining !== null && visibility.daysRemaining > 0 && (
            <span
              dir="ltr"
              className="shrink-0 rounded-full bg-card px-2.5 py-0.5 text-xs font-bold text-foreground border border-border tabular-nums"
            >
              {visibility.daysRemaining} يوم
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {visibility.description}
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

      {visibility.isExpiringSoon && (
        <div className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-xs font-semibold text-foreground">
          <AlertTriangle className="size-4 shrink-0 text-warning" strokeWidth={2} aria-hidden="true" />
          <span>تنبيه: اشتراكك على وشك الانتهاء، جدد مبكراً لضمان عدم توقف ظهورك.</span>
        </div>
      )}

      <ul className="divide-y divide-border rounded-xl border border-border bg-elevated/50">
        {visibility.conditions.map((cond) => (
          <li
            key={cond.key}
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
          >
            <div className="flex items-center gap-2 min-w-0">
              {cond.passed ? (
                <CheckCircle2
                  className="size-4 shrink-0 text-action"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="size-4 shrink-0 text-danger"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
              <span className="font-semibold text-foreground truncate">
                {cond.label}
              </span>
            </div>

            <span
              className={`text-xs font-semibold shrink-0 ${
                cond.passed ? "text-action" : "text-muted-foreground"
              }`}
            >
              {cond.detail}
            </span>
          </li>
        ))}
      </ul>

      {visibility.actionTab && visibility.actionLabel && (
        <Link
          href={`/dashboard?tab=${visibility.actionTab}`}
          scroll={false}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
        >
          <span>{visibility.actionLabel}</span>
          <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </Link>
      )}

      {profile.verification_status === "rejected" && (
        <RejectedIdReuploadForm rejectionReason={profile.rejection_reason} />
      )}

      <ShareProfileButton
        technicianId={profile.id}
        technicianName={profile.full_name}
        isPubliclyVisible={visibility.isPubliclyVisible}
        clientAppUrl={clientAppUrl}
      />

      <div className="pt-1">
        <CalendarReminderButton
          subscriptionEndsAt={profile.subscription_ends_at}
          technicianName={profile.full_name}
          isSubscriptionFuture={
            visibility.daysRemaining !== null && visibility.daysRemaining > 0
          }
        />
      </div>
    </Card>
  );
}
