import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui";
import type { DashboardData } from "../types";
import { ActivationPromptBanner } from "./ActivationPromptBanner";
import { EngagementKpiStrip } from "./EngagementKpiStrip";
import { EngagementStatsCard } from "./EngagementStatsCard";
import { OverviewQuickActionsCard } from "./OverviewQuickActionsCard";
import { RejectedIdReuploadForm } from "./RejectedIdReuploadForm";
import { VisibilityStatusCard } from "./VisibilityStatusCard";

export interface OverviewTabProps {
  data: DashboardData;
  clientAppUrl: string;
  adminWhatsapp?: string;
}

export function OverviewTab({
  data,
  clientAppUrl,
  adminWhatsapp,
}: OverviewTabProps) {
  const { profile, visibility, engagement, hasPendingRequest, requests } = data;
  const pendingRequest = requests.find((r) => r.status === "pending") ?? null;

  if (profile.verification_status !== "approved") {
    const isRejected = profile.verification_status === "rejected";
    return (
      <div className="flex flex-col gap-5 xl:grid xl:grid-cols-12 xl:items-start">
        {isRejected && (
          <div id="rejected-id-reupload" className="order-1 xl:col-span-6 scroll-mt-24">
            <RejectedIdReuploadForm
              rejectionReason={profile.rejection_reason}
              adminWhatsapp={adminWhatsapp}
            />
          </div>
        )}
        <div
          className={
            isRejected ? "order-2 xl:col-span-6" : "order-1 xl:col-span-12"
          }
        >
          <VisibilityStatusCard
            profile={profile}
            visibility={visibility}
            hasPendingRequest={hasPendingRequest}
            adminWhatsapp={adminWhatsapp}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 xl:grid xl:grid-cols-12 xl:items-start">
      <div className="order-1 xl:col-span-12">
        {visibility.isPubliclyVisible ? (
          engagement.showFullAnalytics ? (
            <EngagementKpiStrip engagement={engagement} />
          ) : (
            <Card className="border-accent/25 bg-accent/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-start">
                <Sparkles
                  className="size-5 shrink-0 mt-0.5 text-accent-text"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-foreground">
                    ملفك في بداية انطلاقته — تحليلات التفاعل ستظهر فور تفاعل العملاء
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    أكمل بياناتك وشارك رابط صفحتك مع عملائك للوصول السريع إلى{" "}
                    <span dir="ltr" className="tabular-nums font-bold">
                      5
                    </span>{" "}
                    مشاهدات أو أول نقرة تواصل.
                  </p>
                </div>
              </div>
            </Card>
          )
        ) : (
          <div className="space-y-4">
            <ActivationPromptBanner
              profile={profile}
              visibility={visibility}
              hasPendingRequest={hasPendingRequest}
              pendingRequest={pendingRequest}
              adminWhatsapp={adminWhatsapp}
            />
            {engagement.showFullAnalytics && (
              <EngagementKpiStrip engagement={engagement} />
            )}
          </div>
        )}
      </div>

      <div className="contents xl:flex xl:flex-col xl:gap-5 xl:col-span-7 xl:order-2">
        <div
          className={
            visibility.isPubliclyVisible
              ? "order-2 xl:order-none"
              : "order-3 xl:order-none"
          }
        >
          <EngagementStatsCard
            engagement={engagement}
            profile={profile}
            visibility={visibility}
            hasPendingRequest={hasPendingRequest}
          />
        </div>
        <div className="order-4 xl:order-none">
          <OverviewQuickActionsCard
            profile={profile}
            visibility={visibility}
            clientAppUrl={clientAppUrl}
            hasPendingRequest={hasPendingRequest}
          />
        </div>
      </div>

      <div className="contents xl:flex xl:flex-col xl:gap-5 xl:col-span-5 xl:order-3">
        <div
          className={
            visibility.isPubliclyVisible
              ? "order-3 xl:order-none"
              : "order-2 xl:order-none"
          }
        >
          <VisibilityStatusCard
            profile={profile}
            visibility={visibility}
            hasPendingRequest={hasPendingRequest}
            adminWhatsapp={adminWhatsapp}
          />
        </div>
      </div>
    </div>
  );
}
