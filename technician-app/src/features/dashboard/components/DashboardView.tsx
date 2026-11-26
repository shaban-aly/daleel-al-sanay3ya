import Link from "next/link";
import {
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  UserCog,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Card,
} from "@/components/ui";
import { buildAvatarUrl } from "@/lib/storage";
import type { DashboardData, DashboardTab } from "../types";
import { EngagementStatsCard } from "./EngagementStatsCard";
import { ProfileEditForm } from "./ProfileEditForm";
import { ReviewsReadOnlyList } from "./ReviewsReadOnlyList";
import { SubscriptionPlansSection } from "./SubscriptionPlansSection";
import { VisibilityStatusCard } from "./VisibilityStatusCard";

export interface DashboardViewProps {
  data: DashboardData;
  activeTab: DashboardTab;
  clientAppUrl: string;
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

export function DashboardView({
  data,
  activeTab,
  clientAppUrl,
}: DashboardViewProps) {
  const { profile, visibility } = data;
  const avatarSrc = buildAvatarUrl(profile.avatar_url);
  const initialChar = profile.full_name.trim().charAt(0) || "ص";

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-6 sm:py-8 space-y-5">
      <Card className="p-4 flex items-center gap-3.5">
        <Avatar className="size-14 border border-border-strong shrink-0">
          {avatarSrc && <AvatarImage src={avatarSrc} alt={profile.full_name} />}
          <AvatarFallback>{initialChar}</AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1 space-y-1 text-start">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-foreground truncate">
              {profile.full_name}
            </h1>
            {profile.is_verified && <Badge variant="verified">موثق</Badge>}
          </div>
          <p className="text-xs font-semibold text-muted-foreground truncate">
            {profile.category?.name ?? "مهنة غير محددة"} •{" "}
            {profile.area?.name ?? "منطقة غير محددة"}
          </p>
        </div>
      </Card>

      <nav
        aria-label="أقسام لوحة الصنايعي"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl border border-border bg-elevated p-1.5"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const href =
            tab.id === "overview" ? "/dashboard" : `/dashboard?tab=${tab.id}`;

          return (
            <Link
              key={tab.id}
              href={href}
              scroll={false}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold transition-colors ${
                isActive
                  ? "bg-accent text-on-accent shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-card"
              }`}
            >
              <Icon className="size-3.5 shrink-0" strokeWidth={2} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      {activeTab === "overview" && (
        <div className="space-y-5">
          <VisibilityStatusCard
            profile={profile}
            visibility={visibility}
            clientAppUrl={clientAppUrl}
          />
          <EngagementStatsCard engagement={data.engagement} />
        </div>
      )}

      {activeTab === "profile" && (
        <ProfileEditForm
          profile={profile}
          categories={data.categories}
          areas={data.areas}
        />
      )}

      {activeTab === "subscription" && (
        <SubscriptionPlansSection
          plans={data.plans}
          requests={data.requests}
          hasPendingRequest={data.hasPendingRequest}
          technicianName={profile.full_name}
        />
      )}

      {activeTab === "reviews" && (
        <ReviewsReadOnlyList
          reviews={data.reviews}
          avgRating={profile.avg_rating}
          reviewsCount={profile.reviews_count}
          technicianId={profile.id}
          technicianName={profile.full_name}
          clientAppUrl={clientAppUrl}
        />
      )}
    </div>
  );
}
