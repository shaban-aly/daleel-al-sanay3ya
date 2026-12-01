import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle, Sparkles } from "lucide-react";
import { Card } from "@/components/ui";
import { formatMetricNumber } from "../analytics";
import type { EngagementSummary, TechnicianProfile, VisibilitySummary } from "../types";
import { EngagementDailyChart } from "./EngagementDailyChart";
import { EngagementRecentDaysList } from "./EngagementRecentDaysList";

export interface EngagementStatsCardProps {
  engagement: EngagementSummary;
  profile: TechnicianProfile;
  visibility: VisibilitySummary;
  hasPendingRequest?: boolean;
}

const PREVIEW_KPIS = ["إجمالي المشاهدات", "محاولات الاتصال", "محاولات الواتساب", "طلبات التواصل"];

export function EngagementStatsCard({
  engagement,
  profile,
  visibility,
  hasPendingRequest = false,
}: EngagementStatsCardProps) {
  if (engagement.showFullAnalytics) {
    return (
      <Card className="p-4 md:p-5 space-y-5">
        <EngagementDailyChart engagement={engagement} />
        <EngagementRecentDaysList engagement={engagement} />
      </Card>
    );
  }

  const viewsProgress = Math.min(5, engagement.views30d);
  const progressPct = Math.round((viewsProgress / 5) * 100);

  const thirdItem = !profile.is_active
    ? {
        label: "استوفِ شروط الظهور وشارك رابط صفحتك مع عملائك",
        href: "/dashboard",
        cta: "حساب موقوف — راجع الإدارة",
      }
    : hasPendingRequest
    ? { label: "طلب اشتراكك قيد المراجعة الآن", href: "/dashboard?tab=subscription", cta: "عرض الطلب" }
    : !profile.subscription_ends_at
    ? { label: "اختر الباقة وفعّل اشتراكك للظهور في الدليل", href: "/dashboard?tab=subscription", cta: "اختيار الباقة" }
    : {
        label: "استوفِ شروط الظهور وشارك رابط صفحتك مع عملائك",
        href: visibility.actionTab ? `/dashboard?tab=${visibility.actionTab}` : "/dashboard?tab=subscription",
        cta: visibility.actionLabel ?? "مراجعة الاشتراك",
      };

  const checklist = [
    {
      label: "أضف صورة شخصية واضحة تزيد ثقة العملاء",
      done: Boolean(profile.avatar_url),
      href: "/dashboard?tab=profile",
      cta: "إضافة صورة",
    },
    {
      label: "اكتب نبذة مختصرة من 20 حرفاً على الأقل توضح خبرتك",
      done: Boolean(profile.bio && profile.bio.trim().length >= 20),
      href: "/dashboard?tab=profile",
      cta: "تحديث النبذة",
    },
    { ...thirdItem, done: visibility.isPubliclyVisible },
  ];

  const renderChecklist = (itemClassName: string) => (
    <ul className="space-y-2 pt-1">
      {checklist.map((item) => (
        <li
          key={item.label}
          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 border border-border text-xs ${itemClassName}`}
        >
          <span className="flex items-center gap-2 font-semibold text-foreground">
            {item.done ? (
              <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Circle className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
            )}
            <span className={item.done ? "text-muted-foreground line-through" : ""}>{item.label}</span>
          </span>
          {!item.done && (
            <Link
              href={item.href}
              scroll={false}
              className="inline-flex min-h-11 items-center gap-1 rounded-md px-2.5 font-bold text-accent-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span>{item.cta}</span>
              <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <Card className="p-4 md:p-5 space-y-5">
      <div className="space-y-1 text-start">
        <h2 className="text-lg font-bold text-foreground">تحليلات التفاعل والأداء</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {visibility.isPubliclyVisible
            ? "تُعرض الأرقام التفصيلية والرسوم البيانية فور تسجيل أول نقرة تواصل أو بلوغ 5 مشاهدات خلال 30 يوماً."
            : "تبدأ الإحصائيات تلقائياً فور تفعيل ظهورك في الدليل وتفاعل العملاء."}
        </p>
      </div>

      {visibility.isPubliclyVisible ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 opacity-75">
            {PREVIEW_KPIS.map((label) => (
              <div key={label} className="rounded-xl border border-dashed border-border-strong bg-elevated/60 p-3 text-center space-y-1">
                <p dir="ltr" className="text-xl font-bold text-muted-foreground tabular-nums">—</p>
                <p className="text-xs font-semibold text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-accent/25 bg-accent/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-foreground">
              <span className="flex items-center gap-1.5">
                <Sparkles className="size-4 text-accent-text shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>التقدم نحو تفعيل الإحصائيات التفصيلية</span>
              </span>
              <span className="text-muted-foreground">
                <span dir="ltr" className="tabular-nums font-bold text-foreground">{formatMetricNumber(viewsProgress)} / 5</span>{" "}مشاهدات
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={viewsProgress}
              aria-valuemin={0}
              aria-valuemax={5}
              aria-label="التقدم نحو 5 مشاهدات"
              className="h-2.5 w-full overflow-hidden rounded-full bg-card border border-border"
            >
              <div className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${progressPct}%` }} />
            </div>
            {renderChecklist("bg-card/80")}
          </div>
        </>
      ) : (
        renderChecklist("bg-elevated")
      )}
    </Card>
  );
}
