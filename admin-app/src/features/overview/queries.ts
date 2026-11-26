import { getCachedAdminAccess } from "@/features/auth/queries";
import type { OverviewMetrics } from "./types";

const EMPTY_METRICS: OverviewMetrics = {
  pendingVerifications: 0,
  pendingReceipts: 0,
  activeTechnicians: 0,
  expiredSubscriptions: 0,
  newMessages: 0,
  totalClients: 0,
  publishedReviews: 0,
};

/**
 * جلب المقاييس والإحصائيات للوحة الإدارة بكفاءة وبشكل متوازٍ
 */
export async function fetchOverviewMetrics(): Promise<OverviewMetrics> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return EMPTY_METRICS;
  }

  const supabase = access.supabase;
  const nowIso = new Date().toISOString();

  try {
    const [
      pendingVerificationsRes,
      pendingReceiptsRes,
      activeTechRes,
      expiredSubsRes,
      newMessagesRes,
      totalClientsRes,
      publishedReviewsRes,
    ] = await Promise.all([
      // 1) طلبات التوثيق المعلقة
      supabase
        .from("technicians")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "pending"),

      // 2) إيصالات تجديد الاشتراكات المعلقة
      supabase
        .from("subscription_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),

      // 3) الصنايعية النشطون (موثق ومفعل والاشتراك سارٍ)
      supabase
        .from("technicians")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "approved")
        .eq("is_active", true)
        .gt("subscription_ends_at", nowIso),

      // 4) الاشتراكات المنتهية (موثق ولكن بدون اشتراك أو منتهي)
      supabase
        .from("technicians")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "approved")
        .or(`subscription_ends_at.is.null,subscription_ends_at.lte.${nowIso}`),

      // 5) رسائل التواصل الجديدة غير المقروءة
      supabase
        .from("contact_messages")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),

      // 6) إجمالي العملاء المسجلين غير المحذوفين
      supabase
        .from("client_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("is_deleted", false),

      // 7) التقييمات المنشورة للعملاء غير المحظورين وغير المحذوفين عبر View الدليل العام
      supabase
        .from("public_technician_reviews")
        .select("id", { count: "exact", head: true }),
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
    if (newMessagesRes.error) {
      console.error(
        "Error fetching new contact messages count:",
        newMessagesRes.error.message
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

    return {
      pendingVerifications: pendingVerificationsRes.count ?? 0,
      pendingReceipts: pendingReceiptsRes.count ?? 0,
      activeTechnicians: activeTechRes.count ?? 0,
      expiredSubscriptions: expiredSubsRes.count ?? 0,
      newMessages: newMessagesRes.count ?? 0,
      totalClients: totalClientsRes.count ?? 0,
      publishedReviews: publishedReviewsRes.count ?? 0,
    };
  } catch (error) {
    console.error("Exception fetching overview metrics:", error);
    return EMPTY_METRICS;
  }
}
