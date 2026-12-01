import Link from "next/link";
import { AlertTriangle, ArrowLeft, Clock } from "lucide-react";
import { Card, WhatsAppIcon } from "@/components/ui";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatEgyptianWhatsAppUrl } from "@/lib/utils";
import type { SubscriptionRequestItem, TechnicianProfile, VisibilitySummary } from "../types";

export interface ActivationPromptBannerProps {
  profile: TechnicianProfile;
  visibility: VisibilitySummary;
  hasPendingRequest: boolean;
  pendingRequest?: SubscriptionRequestItem | null;
  adminWhatsapp?: string;
}

const ACTIVATION_STEPS = ["اختر الباقة المناسبة", "حوّل عبر فودافون كاش أو إنستاباي", "ارفع صورة الإيصال للتفعيل"];

const PRIMARY_LINK_CLS =
  "inline-flex min-h-11 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";

const SECONDARY_LINK_CLS =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";

export function ActivationPromptBanner({
  profile,
  visibility,
  hasPendingRequest,
  pendingRequest = null,
  adminWhatsapp = ADMIN_WHATSAPP_NUMBER,
}: ActivationPromptBannerProps) {
  if (visibility.isPubliclyVisible) return null;

  if (!profile.is_active) {
    const supportUrl = formatEgyptianWhatsAppUrl(
      adminWhatsapp,
      `السلام عليكم، أنا الصنايعي ${profile.full_name} وحسابي موقوف مؤقتاً وأحتاج متابعة.`
    );
    return (
      <Card className="border-danger/30 bg-danger/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-start">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="size-5 shrink-0 mt-0.5 text-danger-text" strokeWidth={2} aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">حسابك موقوف مؤقتاً من الإدارة</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              ملفك لا يظهر للعملاء حالياً. تواصل مع دعم الإدارة عبر واتساب لمعرفة السبب وإعادة التفعيل.
            </p>
          </div>
        </div>
        {supportUrl && (
          <a href={supportUrl} target="_blank" rel="noopener noreferrer" className={`${SECONDARY_LINK_CLS} text-xs font-bold`}>
            <WhatsAppIcon className="size-4 text-action-text shrink-0" />
            <span>التواصل مع دعم الإدارة</span>
          </a>
        )}
      </Card>
    );
  }

  if (hasPendingRequest) {
    return (
      <Card className="border-accent/35 bg-accent/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-start">
        <div className="flex items-start gap-2.5">
          <Clock className="size-5 shrink-0 mt-0.5 text-accent-text" strokeWidth={2} aria-hidden="true" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-foreground">
                تم استلام إيصال التحويل — طلب اشتراكك قيد المراجعة
              </h2>
              {pendingRequest?.requested_days && (
                <span className="inline-flex items-center rounded-full border border-accent/35 bg-card px-2.5 py-0.5 text-xs font-bold text-accent-text">
                  <span dir="ltr" className="tabular-nums">{pendingRequest.requested_days}</span>{" "}يوم
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              يراجع فريق الإدارة الإيصال حالياً، وسيظهر ملفك للعملاء تلقائياً فور التأكيد ولا حاجة لإعادة رفع الإيصال.
            </p>
          </div>
        </div>
        <Link href="/dashboard?tab=subscription" scroll={false} className={SECONDARY_LINK_CLS}>
          <span>متابعة حالة الطلب</span>
          <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </Link>
      </Card>
    );
  }

  if (!profile.subscription_ends_at) {
    return (
      <Card className="border-warning/40 bg-warning/10 p-4 md:p-5 space-y-3 text-start">
        <div className="space-y-1">
          <h2 className="text-base md:text-lg font-bold text-foreground">
            تم اعتماد بطاقتك وبياناتك — باقي خطوة واحدة للظهور للعملاء
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            ملفك جاهز، لكنه مخفي عن العملاء حالياً حتى تختار باقة الاشتراك وترفع إيصال التحويل.
          </p>
        </div>
        <ol className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-foreground">
          {ACTIVATION_STEPS.map((step, index) => (
            <li key={step} className="inline-flex items-center gap-2">
              <span dir="ltr" className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-warning text-on-warning text-xs font-bold tabular-nums">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <Link href="/dashboard?tab=subscription" scroll={false} className={`${PRIMARY_LINK_CLS} px-5 py-2.5`}>
          <span>اختيار الباقة وتفعيل الحساب</span>
          <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </Link>
      </Card>
    );
  }

  const isExpired = Boolean(profile.subscription_ends_at) && visibility.actionTab === "subscription";
  const ctaHref = isExpired ? "/dashboard?tab=subscription" : visibility.actionTab ? `/dashboard?tab=${visibility.actionTab}` : null;
  const ctaText = isExpired ? "تجديد الاشتراك الآن" : visibility.actionLabel;

  return (
    <Card className="border-warning/40 bg-warning/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-start">
      <div className="space-y-1">
        <h2 className="text-base font-bold text-foreground">
          {isExpired ? "انتهى اشتراكك — ملفك مخفي عن العملاء حالياً" : visibility.headline}
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">{visibility.description}</p>
      </div>
      {ctaHref && ctaText && (
        <Link href={ctaHref} scroll={false} className={PRIMARY_LINK_CLS}>
          <span>{ctaText}</span>
          <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </Link>
      )}
    </Card>
  );
}
