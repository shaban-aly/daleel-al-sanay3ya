import { createServerClient } from "@/lib/supabase/server";
import type { OverviewMetrics } from "./types";

/**
 * جلب المقاييس والإحصائيات الأربعة للوحة الإدارة بكفاءة وبشكل متوازٍ
 */
export async function fetchOverviewMetrics(): Promise<OverviewMetrics> {
  const supabase = await createServerClient();
  const nowIso = new Date().toISOString();

  try {
    const [
      pendingVerificationsRes,
      pendingReceiptsRes,
      activeTechRes,
      expiredSubsRes,
      newMessagesRes,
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

    return {
      pendingVerifications: pendingVerificationsRes.count ?? 0,
      pendingReceipts: pendingReceiptsRes.count ?? 0,
      activeTechnicians: activeTechRes.count ?? 0,
      expiredSubscriptions: expiredSubsRes.count ?? 0,
      newMessages: newMessagesRes.count ?? 0,
    };
  } catch (error) {
    console.error("Exception fetching overview metrics:", error);
    return {
      pendingVerifications: 0,
      pendingReceipts: 0,
      activeTechnicians: 0,
      expiredSubscriptions: 0,
      newMessages: 0,
    };
  }
}
