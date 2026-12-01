import Link from "next/link";
import { ArrowLeft, CalendarClock, Share2 } from "lucide-react";
import { Card } from "@/components/ui";
import { cn, formatArabicFullDate } from "@/lib/utils";
import type { TechnicianProfile, VisibilitySummary } from "../types";
import { ShareProfileButton } from "./ShareProfileButton";

export interface OverviewQuickActionsCardProps {
  profile: TechnicianProfile;
  visibility: VisibilitySummary;
  clientAppUrl: string;
  hasPendingRequest?: boolean;
}

const REFERENCE_CYCLE_DAYS = 30;

export function OverviewQuickActionsCard({
  profile,
  visibility,
  clientAppUrl,
  hasPendingRequest = false,
}: OverviewQuickActionsCardProps) {
  const endDateFormatted = formatArabicFullDate(profile.subscription_ends_at);
  const daysRemaining = visibility.daysRemaining;
  const hasActiveDays = daysRemaining !== null && daysRemaining > 0;
  const effectiveDays = hasActiveDays ? daysRemaining : 0;
  const isExpiringWindow = hasActiveDays && visibility.isExpiringSoon;
  const hasExpiredDate = Boolean(profile.subscription_ends_at) && !hasActiveDays;
  const isAwaitingActivation =
    profile.is_active &&
    !profile.subscription_ends_at &&
    !hasActiveDays &&
    profile.verification_status === "approved";

  const progressPercent = Math.min(
    100,
    Math.max(effectiveDays > 0 ? 6 : 0, Math.round((effectiveDays / REFERENCE_CYCLE_DAYS) * 100))
  );

  const barColorClass = !profile.is_active
    ? "bg-danger"
    : hasActiveDays && !visibility.isExpiringSoon
    ? "bg-action"
    : isExpiringWindow
    ? "bg-warning"
    : hasPendingRequest
    ? "bg-accent"
    : isAwaitingActivation
    ? "bg-warning/80"
    : "bg-danger";

  const statusPillClass = !profile.is_active
    ? "border-danger/40 bg-danger/15 text-danger-text"
    : hasActiveDays && !visibility.isExpiringSoon
    ? "border-action/40 bg-action/15 text-foreground"
    : isExpiringWindow
    ? "border-warning/40 bg-warning/15 text-foreground"
    : hasPendingRequest
    ? "border-accent/35 bg-accent/10 text-accent-text"
    : isAwaitingActivation
    ? "border-warning/40 bg-warning/15 text-warning-text"
    : hasExpiredDate
    ? "border-danger/40 bg-danger/15 text-danger-text"
    : "border-border-strong bg-elevated text-muted-foreground";

  const shareEmptyNotice = !profile.is_active
    ? "الحساب موقوف مؤقتاً من الإدارة."
    : hasPendingRequest
    ? "تم استلام إيصال التحويل — تتوفر أزرار المشاركة فور مراجعة وتفعيل الاشتراك."
    : isAwaitingActivation
    ? "تتوفر أزرار مشاركة صفحتك فور تفعيل الاشتراك واستيفاء شروط الظهور."
    : "تتوفر أزرار مشاركة صفحتك فور تجديد الاشتراك واستيفاء شروط الظهور.";

  const isUrgentCta =
    profile.is_active && !hasPendingRequest && (isExpiringWindow || hasExpiredDate || isAwaitingActivation);

  const ctaLabel = hasPendingRequest
    ? "متابعة طلب الاشتراك"
    : isAwaitingActivation
    ? "اختيار الباقة وتفعيل الحساب"
    : isExpiringWindow || hasExpiredDate
    ? "تجديد الاشتراك الآن"
    : "إدارة الاشتراك والباقات";

  return (
    <Card className="p-4 md:p-5 space-y-4">
      <div className="flex items-center gap-2 text-start">
        <Share2 className="size-4 text-accent-text shrink-0" strokeWidth={2} aria-hidden="true" />
        <h2 className="text-base font-bold text-foreground">مشاركة الصفحة وإدارة الاشتراك</h2>
      </div>

      {visibility.isPubliclyVisible ? (
        <ShareProfileButton
          technicianId={profile.id}
          technicianName={profile.full_name}
          isPubliclyVisible={visibility.isPubliclyVisible}
          clientAppUrl={clientAppUrl}
        />
      ) : (
        <p className="rounded-xl border border-border bg-elevated px-3.5 py-3 text-xs font-semibold text-muted-foreground leading-relaxed text-start">
          {shareEmptyNotice}
        </p>
      )}

      <div className="border-t border-border pt-4 space-y-3 text-start">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <CalendarClock className="size-4 shrink-0 text-accent-text" strokeWidth={2} aria-hidden="true" />
            {endDateFormatted ? (
              <span>
                ينتهي الاشتراك:{" "}
                <span dir="ltr" className="tabular-nums font-bold text-foreground">{endDateFormatted}</span>
              </span>
            ) : (
              <span>حالة الاشتراك</span>
            )}
          </div>

          <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold shrink-0", statusPillClass)}>
            {!profile.is_active ? (
              "حساب موقوف"
            ) : hasActiveDays && !visibility.isExpiringSoon ? (
              <>متبقي <span dir="ltr" className="tabular-nums">{effectiveDays}</span> يوم</>
            ) : isExpiringWindow ? (
              <>ينتهي قريباً — <span dir="ltr" className="tabular-nums">{effectiveDays}</span> يوم</>
            ) : hasPendingRequest ? (
              "طلب قيد المراجعة"
            ) : hasExpiredDate ? (
              "منتهي الاشتراك"
            ) : (
              "بانتظار التفعيل"
            )}
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="المدة المتبقية من الاشتراك"
          className="h-2.5 w-full overflow-hidden rounded-full bg-elevated border border-border"
        >
          <div
            className={cn("h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none", barColorClass)}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {profile.is_active && (
          <div className="flex items-center justify-end">
            <Link
              href="/dashboard?tab=subscription"
              scroll={false}
              className={cn(
                "inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                isUrgentCta
                  ? "bg-accent text-on-accent transition-opacity hover:opacity-90"
                  : "border border-border-strong bg-elevated text-foreground transition-colors hover:bg-popover"
              )}
            >
              <span>{ctaLabel}</span>
              <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </Card>
  );
}
