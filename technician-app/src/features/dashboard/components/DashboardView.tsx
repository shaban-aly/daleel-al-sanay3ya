import type { PublicAppSettings } from "@/lib/settings";
import type { DashboardData, DashboardTab } from "../types";
import { DashboardNavRail } from "./DashboardNavRail";
import { OverviewTab } from "./OverviewTab";
import { ProfileEditForm } from "./ProfileEditForm";
import { ReviewsReadOnlyList } from "./ReviewsReadOnlyList";
import { SubscriptionPlansSection } from "./SubscriptionPlansSection";

export interface DashboardViewProps {
  data: DashboardData;
  activeTab: DashboardTab;
  clientAppUrl: string;
  publicSettings?: PublicAppSettings;
}

const SECTION_HEADING: Record<
  DashboardTab,
  { title: string; subtitle: string }
> = {
  overview: {
    title: "نظرة عامة على حسابك وأدائك",
    subtitle: "تابع حالة الظهور في الدليل وإحصائيات تفاعل العملاء خلال 30 يوماً.",
  },
  profile: {
    title: "تعديل بيانات الملف الشخصي",
    subtitle: "حدّث أرقام التواصل والمنطقة والنبذة والصورة الشخصية.",
  },
  subscription: {
    title: "إدارة الاشتراك وطلبات التجديد",
    subtitle: "قارن الباقات الأربع وحوّل المبلغ وارفع إيصال التحويل للتجديد.",
  },
  reviews: {
    title: "تقييمات العملاء المنشورة",
    subtitle: "راجع آراء العملاء في ملفك العام وأبلغ عن أي تقييم مخالف.",
  },
};

export function DashboardView({
  data,
  activeTab,
  clientAppUrl,
  publicSettings,
}: DashboardViewProps) {
  const { profile, visibility } = data;
  const heading = SECTION_HEADING[activeTab];
  const categorySortOrder =
    data.categories.find((c) => c.id === profile.category_id)?.sort_order ?? 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="lg:grid lg:grid-cols-[272px_minmax(0,1fr)] xl:grid-cols-[288px_minmax(0,1fr)] lg:gap-6 lg:items-start space-y-5 lg:space-y-0">
        <DashboardNavRail
          profile={profile}
          visibility={visibility}
          currentPlan={data.currentPlan}
          activeTab={activeTab}
          clientAppUrl={clientAppUrl}
          categorySortOrder={categorySortOrder}
          adminWhatsapp={publicSettings?.adminWhatsapp}
          hasPendingRequest={data.hasPendingRequest}
        />

        <section className="min-w-0 space-y-5">
          <div className="space-y-5">
            <header className="space-y-1 text-start">
              <h1 className="text-xl md:text-2xl font-bold leading-snug text-foreground text-balance">
                {heading.title}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {heading.subtitle}
              </p>
            </header>

            {activeTab === "overview" && (
              <OverviewTab
                data={data}
                clientAppUrl={clientAppUrl}
                adminWhatsapp={publicSettings?.adminWhatsapp}
              />
            )}

            {activeTab === "profile" && (
              <ProfileEditForm
                profile={profile}
                categories={data.categories}
                areas={data.areas}
                adminWhatsapp={publicSettings?.adminWhatsapp}
              />
            )}

            {activeTab === "subscription" && (
              <SubscriptionPlansSection
                plans={data.plans}
                requests={data.requests}
                hasPendingRequest={data.hasPendingRequest}
                technicianName={profile.full_name}
                verificationStatus={profile.verification_status}
                isActive={profile.is_active}
                currentPlan={data.currentPlan}
                subscriptionEndsAt={profile.subscription_ends_at}
                daysRemaining={visibility.daysRemaining}
                vodafoneCashNumber={publicSettings?.vodafoneCashNumber}
                instapayHandle={publicSettings?.instapayHandle}
                adminWhatsapp={publicSettings?.adminWhatsapp}
                adminPhone={publicSettings?.adminPhone}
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
                isPubliclyVisible={visibility.isPubliclyVisible}
                adminWhatsapp={publicSettings?.adminWhatsapp}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
