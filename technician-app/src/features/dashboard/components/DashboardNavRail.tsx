import Link from "next/link";
import {
  ArrowLeft,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  MessageSquare,
  UserCog,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage, Badge, Card, WhatsAppIcon } from "@/components/ui";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { buildAvatarUrl } from "@/lib/storage";
import { formatEgyptianWhatsAppUrl, getCategoryColorVar } from "@/lib/utils";
import type {
  ActivePlanSummary,
  DashboardTab,
  TechnicianProfile,
  VisibilitySummary,
} from "../types";
import { getTechnicianStatusBadge } from "../visibility";

export interface DashboardNavRailProps {
  profile: TechnicianProfile;
  visibility: VisibilitySummary;
  currentPlan: ActivePlanSummary;
  activeTab: DashboardTab;
  clientAppUrl: string;
  categorySortOrder?: number;
  adminWhatsapp?: string;
}

const TABS: Array<{
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
  { id: "profile", label: "تعديل بياناتي", icon: UserCog },
  { id: "subscription", label: "الاشتراك", icon: CreditCard },
  { id: "reviews", label: "التقييمات", icon: MessageSquare },
];

export function DashboardNavRail({
  profile,
  visibility,
  currentPlan,
  activeTab,
  clientAppUrl,
  categorySortOrder = 0,
  adminWhatsapp = ADMIN_WHATSAPP_NUMBER,
}: DashboardNavRailProps) {
  const avatarSrc = buildAvatarUrl(profile.avatar_url);
  const initialChar = profile.full_name.trim().charAt(0) || "ص";
  const categoryColorVar = getCategoryColorVar(categorySortOrder);
  const previewUrl = `${clientAppUrl.replace(/\/+$/, "")}/technicians/${profile.id}?src=tech_preview`;

  const statusBadge = getTechnicianStatusBadge(profile, visibility);
  const supportWhatsappUrl = formatEgyptianWhatsAppUrl(
    adminWhatsapp,
    !profile.is_active
      ? `السلام عليكم، أنا الصنايعي ${profile.full_name} وحسابي موقوف مؤقتاً وأحتاج متابعة.`
      : `السلام عليكم، أنا الصنايعي ${profile.full_name} وأحتاج مساعدة بخصوص حالة الظهور في الدليل.`
  );

  const hasSubAlert = visibility.isExpiringSoon || visibility.daysRemaining === 0;
  const hasRejAlert = profile.verification_status === "rejected";
  const subtitle = `${profile.category?.name ?? "مهنة غير محددة"} • ${profile.area?.name ?? "منطقة غير محددة"}`;

  const renderLinks = (isDesktop: boolean) =>
    TABS.map((tab) => {
      const Icon = tab.icon;
      const isActive = activeTab === tab.id;
      const href = tab.id === "overview" ? "/dashboard" : `/dashboard?tab=${tab.id}`;
      const showDot = (tab.id === "subscription" && hasSubAlert) || (tab.id === "overview" && hasRejAlert);
      const dotColor = isActive ? "bg-on-accent" : hasRejAlert && tab.id === "overview" ? "bg-danger" : "bg-warning";

      if (!isDesktop) {
        return (
          <Link
            key={tab.id}
            href={href}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            aria-label={tab.label}
            title={tab.label}
            className={`relative inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-[background-color,color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isActive
                ? "flex-1 min-w-0 px-3 bg-accent text-on-accent shadow-xs"
                : "shrink-0 min-w-11 px-2.5 sm:px-3.5 text-muted-foreground hover:text-foreground hover:bg-card"
            }`}
          >
            <Icon className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className={isActive ? "truncate" : "sr-only sm:not-sr-only"}>{tab.label}</span>
            {showDot && (
              <span
                className={
                  isActive
                    ? "size-2 rounded-full shrink-0 bg-on-accent"
                    : `absolute top-1.5 end-1.5 size-2 rounded-full ${dotColor}`
                }
                aria-hidden="true"
              />
            )}
          </Link>
        );
      }

      return (
        <Link
          key={tab.id}
          href={href}
          scroll={false}
          aria-current={isActive ? "page" : undefined}
          className={`flex min-h-11 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
            isActive ? "bg-accent text-on-accent" : "text-foreground hover:bg-elevated"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Icon className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{tab.label}</span>
          </span>
          {showDot && (
            <span className={`size-2.5 rounded-full shrink-0 ${dotColor}`} aria-hidden="true" />
          )}
        </Link>
      );
    });

  const renderStatusPlanBox = () => (
    <div className="rounded-xl border border-border bg-elevated px-3 py-2.5 text-xs space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`font-bold ${visibility.isPubliclyVisible ? "text-action-text" : "text-muted-foreground"}`}>
          {visibility.isPubliclyVisible ? "ظاهر في الدليل" : "مخفي حالياً"}
        </span>
        {visibility.daysRemaining !== null && visibility.daysRemaining > 0 && (
          <span className="font-semibold text-foreground">
            <span dir="ltr" className="tabular-nums font-bold">{visibility.daysRemaining}</span> يوم متبقي
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-1.5 text-start">
        <span className="text-muted-foreground shrink-0">الخطة الحالية:</span>
        <span className="font-bold text-accent-text">{currentPlan.label}</span>
      </div>
    </div>
  );

  return (
    <>
      <div className="lg:hidden space-y-4">
        <Card className="p-4 space-y-3">
          <div className="flex items-center gap-3.5 text-start">
            <Avatar className="size-14 border border-border-strong shrink-0">
              {avatarSrc && <AvatarImage src={avatarSrc} alt={profile.full_name} />}
              <AvatarFallback colorVar={categoryColorVar}>{initialChar}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-base font-bold leading-snug text-foreground">{profile.full_name}</p>
                {!visibility.isPubliclyVisible && (
                  <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                )}
                {profile.is_verified && <Badge variant="verified">موثق</Badge>}
              </div>
              <p className="text-xs font-semibold text-muted-foreground leading-relaxed">{subtitle}</p>
            </div>
          </div>

          {renderStatusPlanBox()}
        </Card>

        <nav aria-label="أقسام لوحة الصنايعي" className="flex items-center gap-1.5 rounded-xl border border-border bg-elevated p-1.5 lg:hidden">
          {renderLinks(false)}
        </nav>
      </div>

      <aside className="hidden lg:block lg:sticky lg:top-24 space-y-4">
        <Card className="p-5 space-y-4">
          <div className="flex flex-col items-center text-center space-y-3">
            <Avatar className="size-16 border border-border-strong shrink-0">
              {avatarSrc && <AvatarImage src={avatarSrc} alt={profile.full_name} />}
              <AvatarFallback colorVar={categoryColorVar} className="text-lg">{initialChar}</AvatarFallback>
            </Avatar>
            <div className="w-full space-y-1">
              <p className="text-base font-bold text-foreground truncate">{profile.full_name}</p>
              <p className="text-xs font-semibold text-muted-foreground truncate">{subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
              {profile.is_verified && <Badge variant="verified">موثق</Badge>}
            </div>
          </div>

          {renderStatusPlanBox()}
        </Card>

        <nav aria-label="أقسام لوحة الصنايعي" className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-2 space-y-1">
          {renderLinks(true)}
        </nav>

        {visibility.isPubliclyVisible ? (
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>معاينة صفحتي</span>
            <ExternalLink className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </a>
        ) : visibility.actionTab && visibility.actionLabel ? (
          <Link
            href={`/dashboard?tab=${visibility.actionTab}`}
            scroll={false}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>{visibility.actionLabel}</span>
            <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </Link>
        ) : !profile.is_active ? (
          supportWhatsappUrl && (
            <a
              href={supportWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <WhatsAppIcon className="size-4 text-action-text shrink-0" />
              <span>تواصل مع دعم الإدارة</span>
            </a>
          )
        ) : profile.verification_status === "rejected" ? (
          activeTab === "overview" ? (
            <a
              href="#rejected-id-reupload"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <span>إعادة رفع البطاقة</span>
              <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </a>
          ) : (
            <Link
              href="/dashboard?tab=overview"
              scroll={false}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <span>إعادة رفع البطاقة</span>
              <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>
          )
        ) : (
          supportWhatsappUrl && (
            <a
              href={supportWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <WhatsAppIcon className="size-4 text-action-text shrink-0" />
              <span>تواصل مع دعم الإدارة</span>
            </a>
          )
        )}
      </aside>
    </>
  );
}
