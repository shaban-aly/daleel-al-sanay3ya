import { getCachedAdminAccess } from "@/features/auth/queries";
import type { OverviewMetrics } from "./types";

const EMPTY_METRICS: OverviewMetrics = {
  pendingVerifications: 0,
  pendingReceipts: 0,
  activeTechnicians: 0,
  expiredSubscriptions: 0,
  expiringSoonCount: 0,
  newMessages: 0,
  newServiceRequests: 0,
  totalClients: 0,
  publishedReviews: 0,
  totalViews30d: 0,
  totalContactClicks30d: 0,
};

const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000;

interface OverviewEngagementRow {
  total_views_30d?: number | string | null;
  total_contact_clicks_30d?: number | string | null;
}

/**
 * جلب المقاييس والإحصائيات للوحة الإدارة بكفاءة وبشكل متوازٍ
 */
export async function fetchOverviewMetrics(): Promise<OverviewMetrics> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return EMPTY_METRICS;
  }

  const supabase = access.supabase;
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const fiveDaysFromNowIso = new Date(now + FIVE_DAYS_MS).toISOString();

  try {
    const [
      pendingVerificationsRes,
      pendingReceiptsRes,
      activeTechRes,
      expiredSubsRes,
      expiringSoonRes,
      newMessagesRes,
      newServiceRequestsRes,
      totalClientsRes,
      publishedReviewsRes,
      engagementRes,
    ] = await Promise.all([
      // 1) طلبات الاعتماد المعلقة
      supabase
        .from("technicians")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "pending"),

      // 2) إيصالات تجديد الاشتراكات المعلقة
      supabase
        .from("subscription_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),

      // 3) الصنايعية النشطون (معتمد ومفعل والاشتراك سارٍ)
      supabase
        .from("technicians")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "approved")
        .eq("is_active", true)
        .gt("subscription_ends_at", nowIso),

      // 4) الاشتراكات المنتهية (معتمد ولكن بدون اشتراك أو منتهي)
      supabase
        .from("technicians")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "approved")
        .or(`subscription_ends_at.is.null,subscription_ends_at.lte.${nowIso}`),

      // 5) الاشتراكات التي أوشكت على الانتهاء (<= 5 أيام)
      supabase
        .from("technicians")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "approved")
        .eq("is_active", true)
        .gt("subscription_ends_at", nowIso)
        .lte("subscription_ends_at", fiveDaysFromNowIso),

      // 6) رسائل التواصل الجديدة غير المقروءة
      supabase
        .from("contact_messages")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),

      // 7) طلبات توفير الفنيين الجديدة
      supabase
        .from("service_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),

      // 7) إجمالي العملاء المسجلين غير المحذوفين
      supabase
        .from("client_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("is_deleted", false),

      // 8) التقييمات المنشورة للعملاء غير المحظورين وغير المحذوفين عبر View الدليل العام
      supabase
        .from("public_technician_reviews")
        .select("id", { count: "exact", head: true }),

      // 9) إجمالي المشاهدات ونقرات التواصل خلال آخر 30 يوماً
      supabase.rpc("admin_get_overview_engagement"),
    ]);

    if (pendingVerificationsRes.error) {
      console.error(
        "Error fetching pending verifications count:",
        pendingVerificationsRes.error.message
      );
    }
    if (pendingReceiptsRes.error) {
      console.error(
        "Error fetching pending receipts count:",
        pendingReceiptsRes.error.message
      );
    }
    if (activeTechRes.error) {
      console.error(
        "Error fetching active technicians count:",
        activeTechRes.error.message
      );
    }
    if (expiredSubsRes.error) {
      console.error(
        "Error fetching expired subscriptions count:",
        expiredSubsRes.error.message
      );
    }
    if (expiringSoonRes.error) {
      console.error(
        "Error fetching expiring soon technicians count:",
        expiringSoonRes.error.message
      );
    }
    if (newMessagesRes.error) {
      console.error(
        "Error fetching new contact messages count:",
        newMessagesRes.error.message
      );
    }
    if (newServiceRequestsRes.error) {
      console.error(
        "Error fetching new service requests count:",
        newServiceRequestsRes.error.message
      );
    }
    if (totalClientsRes.error) {
      console.error(
        "Error fetching total clients count:",
        totalClientsRes.error.message
      );
    }
    if (publishedReviewsRes.error) {
      console.error(
        "Error fetching published reviews count:",
        publishedReviewsRes.error.message
      );
    }
    if (engagementRes.error) {
      console.error(
        "Error fetching overview engagement stats:",
        engagementRes.error.message
      );
    }

    const rawEngagement = Array.isArray(engagementRes.data)
      ? (engagementRes.data[0] as OverviewEngagementRow | undefined)
      : (engagementRes.data as OverviewEngagementRow | null);

    return {
      pendingVerifications: pendingVerificationsRes.count ?? 0,
      pendingReceipts: pendingReceiptsRes.count ?? 0,
      activeTechnicians: activeTechRes.count ?? 0,
      expiredSubscriptions: expiredSubsRes.count ?? 0,
      expiringSoonCount: expiringSoonRes.count ?? 0,
      newMessages: newMessagesRes.count ?? 0,
      newServiceRequests: newServiceRequestsRes.count ?? 0,
      totalClients: totalClientsRes.count ?? 0,
      publishedReviews: publishedReviewsRes.count ?? 0,
      totalViews30d: Number(rawEngagement?.total_views_30d ?? 0) || 0,
      totalContactClicks30d:
        Number(rawEngagement?.total_contact_clicks_30d ?? 0) || 0,
    };
  } catch (error) {
    console.error("Exception fetching overview metrics:", error);
    return EMPTY_METRICS;
  }
}
