import {
  getCachedAdminAccess,
  type AdminSupabaseClient,
} from "@/features/auth/queries";
import { getExpiringSoonDaysSetting } from "@/features/settings/queries";
import { buildAvatarUrl } from "@/lib/storage";
import type {
  OverviewFeeds,
  OverviewMetrics,
  OverviewRecentReview,
  OverviewRecentTechnician,
  OverviewReviewStatus,
  OverviewTopEngagedTechnician,
  OverviewVerificationStatus,
} from "./types";

const EMPTY_METRICS: OverviewMetrics = {
  pendingVerifications: 0,
  pendingReceipts: 0,
  activeTechnicians: 0,
  expiredSubscriptions: 0,
  expiringSoonCount: 0,
  expiringSoonDays: 5,
  newMessages: 0,
  newServiceRequests: 0,
  totalClients: 0,
  publishedReviews: 0,
  totalViews30d: 0,
  totalContactClicks30d: 0,
};

const EMPTY_FEEDS: OverviewFeeds = {
  recentTechnicians: [],
  recentReviews: [],
  topEngagedTechnicians: [],
};

const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_ENGAGED_CANDIDATE_LIMIT = 20;
const TOP_ENGAGED_DISPLAY_LIMIT = 3;

interface OverviewEngagementRow {
  total_views_30d?: number | string | null;
  total_contact_clicks_30d?: number | string | null;
}

interface RawNameRelation {
  name: string;
}

interface RawTechnicianNameRelation {
  full_name: string | null;
}

interface RawClientProfileRelation {
  full_name: string | null;
  is_banned: boolean | null;
  is_deleted: boolean | null;
}

interface RawRecentTechnicianRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  verification_status: OverviewVerificationStatus;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  categories: RawNameRelation | RawNameRelation[] | null;
  areas: RawNameRelation | RawNameRelation[] | null;
}

interface RawRecentReviewRow {
  id: string;
  technician_id: string;
  rating: number;
  comment: string | null;
  status: OverviewReviewStatus;
  created_at: string;
  technicians: RawTechnicianNameRelation | RawTechnicianNameRelation[] | null;
  client_profiles:
    | RawClientProfileRelation
    | RawClientProfileRelation[]
    | null;
}

interface RawTechnicianStatsRow {
  technician_id: string;
  views_30d: number | string | null;
  contact_clicks_30d: number | string | null;
}

interface RawTopTechnicianRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  verification_status: OverviewVerificationStatus;
  is_verified: boolean;
  is_active: boolean;
  subscription_ends_at: string | null;
  categories: RawNameRelation | RawNameRelation[] | null;
  areas: RawNameRelation | RawNameRelation[] | null;
}

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function normalizeVerificationStatus(
  status: string | null | undefined
): OverviewVerificationStatus {
  if (status === "approved" || status === "rejected") {
    return status;
  }
  return "pending";
}

function normalizeReviewStatus(
  status: string | null | undefined
): OverviewReviewStatus {
  return status === "hidden" ? "hidden" : "published";
}

async function fetchRecentTechnicians(
  supabase: AdminSupabaseClient
): Promise<OverviewRecentTechnician[]> {
  try {
    const { data, error } = await supabase
      .from("technicians")
      .select(
        "id, full_name, avatar_url, verification_status, is_verified, is_active, created_at, categories(name), areas(name)"
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(3);

    if (error) {
      console.error("Error fetching recent technicians:", error.message);
      return [];
    }

    if (!Array.isArray(data)) {
      return [];
    }

    const rows = data as unknown as RawRecentTechnicianRow[];

    return rows.map((row) => {
      const category = unwrapRelation(row.categories);
      const area = unwrapRelation(row.areas);

      return {
        id: row.id,
        fullName: row.full_name,
        fullAvatarUrl: buildAvatarUrl(row.avatar_url),
        categoryName: category?.name || "مهنة غير محددة",
        areaName: area?.name || "منطقة غير محددة",
        verificationStatus: normalizeVerificationStatus(row.verification_status),
        isVerified: Boolean(row.is_verified),
        isActive: Boolean(row.is_active),
        createdAt: row.created_at,
      };
    });
  } catch (error) {
    console.error("Exception fetching recent technicians:", error);
    return [];
  }
}

async function fetchRecentReviews(
  supabase: AdminSupabaseClient
): Promise<OverviewRecentReview[]> {
  try {
    const { data, error } = await supabase
      .from("technician_reviews")
      .select(
        "id, technician_id, rating, comment, status, created_at, technicians(full_name), client_profiles(full_name, is_banned, is_deleted)"
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(3);

    if (error) {
      console.error("Error fetching recent reviews:", error.message);
      return [];
    }

    if (!Array.isArray(data)) {
      return [];
    }

    const rows = data as unknown as RawRecentReviewRow[];

    return rows.map((row) => {
      const technician = unwrapRelation(row.technicians);
      const clientProfile = unwrapRelation(row.client_profiles);
      const trimmedComment = row.comment?.trim();
      const reviewerName =
        !clientProfile || clientProfile.is_deleted
          ? "عميل"
          : clientProfile.full_name?.trim() || "عميل";

      return {
        id: row.id,
        technicianId: row.technician_id,
        technicianName: technician?.full_name?.trim() || "صنايعي غير معروف",
        rating: Number(row.rating ?? 0) || 0,
        comment: trimmedComment ? trimmedComment : null,
        status: normalizeReviewStatus(row.status),
        reviewerName,
        createdAt: row.created_at,
      };
    });
  } catch (error) {
    console.error("Exception fetching recent reviews:", error);
    return [];
  }
}

async function fetchTopEngagedTechnicians(
  supabase: AdminSupabaseClient
): Promise<OverviewTopEngagedTechnician[]> {
  try {
    const { data: statsData, error: statsError } = await supabase.rpc(
      "admin_list_technician_stats"
    );

    if (statsError) {
      console.error(
        "Error fetching top engaged technician stats:",
        statsError.message
      );
      return [];
    }

    if (!Array.isArray(statsData)) {
      return [];
    }

    const candidates = (statsData as RawTechnicianStatsRow[])
      .map((row) => ({
        technicianId: row.technician_id,
        views30d: Number(row.views_30d ?? 0) || 0,
        contactClicks30d: Number(row.contact_clicks_30d ?? 0) || 0,
      }))
      .filter(
        (item) =>
          Boolean(item.technicianId) &&
          (item.views30d > 0 || item.contactClicks30d > 0)
      )
      .sort((a, b) => {
        if (b.contactClicks30d !== a.contactClicks30d) {
          return b.contactClicks30d - a.contactClicks30d;
        }
        if (b.views30d !== a.views30d) {
          return b.views30d - a.views30d;
        }
        return a.technicianId.localeCompare(b.technicianId);
      })
      .slice(0, TOP_ENGAGED_CANDIDATE_LIMIT);

    if (candidates.length === 0) {
      return [];
    }

    const candidateIds = candidates.map((item) => item.technicianId);

    const { data: techData, error: techError } = await supabase
      .from("technicians")
      .select(
        "id, full_name, avatar_url, verification_status, is_verified, is_active, subscription_ends_at, categories(name), areas(name)"
      )
      .in("id", candidateIds);

    if (techError) {
      console.error(
        "Error fetching top engaged technician profiles:",
        techError.message
      );
      return [];
    }

    if (!Array.isArray(techData)) {
      return [];
    }

    const techById = new Map<string, RawTopTechnicianRow>();
    for (const row of techData as unknown as RawTopTechnicianRow[]) {
      if (row?.id) {
        techById.set(row.id, row);
      }
    }

    const nowMs = Date.now();
    const results: OverviewTopEngagedTechnician[] = [];

    for (const candidate of candidates) {
      const tech = techById.get(candidate.technicianId);
      const subscriptionEndsMs = tech?.subscription_ends_at
        ? Date.parse(tech.subscription_ends_at)
        : Number.NaN;
      if (
        !tech ||
        tech.is_active !== true ||
        tech.verification_status !== "approved" ||
        !Number.isFinite(subscriptionEndsMs) ||
        subscriptionEndsMs <= nowMs
      ) {
        continue;
      }

      const category = unwrapRelation(tech.categories);
      const area = unwrapRelation(tech.areas);

      results.push({
        id: tech.id,
        fullName: tech.full_name,
        fullAvatarUrl: buildAvatarUrl(tech.avatar_url),
        categoryName: category?.name || "مهنة غير محددة",
        areaName: area?.name || "منطقة غير محددة",
        isVerified: Boolean(tech.is_verified),
        isActive: Boolean(tech.is_active),
        verificationStatus: normalizeVerificationStatus(tech.verification_status),
        views30d: candidate.views30d,
        contactClicks30d: candidate.contactClicks30d,
      });

      if (results.length >= TOP_ENGAGED_DISPLAY_LIMIT) {
        break;
      }
    }

    return results;
  } catch (error) {
    console.error("Exception fetching top engaged technicians:", error);
    return [];
  }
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
  const expiringSoonDays = await getExpiringSoonDaysSetting();
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const expiringSoonCutoffIso = new Date(
    now + expiringSoonDays * DAY_MS
  ).toISOString();

  try {
    const [
      pendingVerificationsRes,
      pendingReceiptsRes,
      activeTechRes,
      expiredSubsRes,
      expiringSoonRes,
      pendingReceiptTechIdsRes,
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

      // 5) الاشتراكات التي أوشكت على الانتهاء (<= expiringSoonDays أيام)
      supabase
        .from("technicians")
        .select("id")
        .eq("verification_status", "approved")
        .eq("is_active", true)
        .gt("subscription_ends_at", nowIso)
        .lte("subscription_ends_at", expiringSoonCutoffIso)
        .limit(1000),

      // 5ب) معرّفات الصنايعية أصحاب الإيصالات المعلقة لاستبعادهم من قائمة التذكير
      supabase
        .from("subscription_requests")
        .select("technician_id")
        .eq("status", "pending")
        .limit(1000),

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
    if (pendingReceiptTechIdsRes.error) {
      console.error(
        "Error fetching pending subscription request technician IDs:",
        pendingReceiptTechIdsRes.error.message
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

    const pendingTechnicianIds = new Set(
      (
        (pendingReceiptTechIdsRes.data ?? []) as Array<{
          technician_id: string | null;
        }>
      )
        .map((row) => row.technician_id)
        .filter((id): id is string => Boolean(id))
    );

    const expiringSoonCount = expiringSoonRes.error
      ? 0
      : ((expiringSoonRes.data ?? []) as Array<{ id: string }>).filter(
          (row) => Boolean(row.id) && !pendingTechnicianIds.has(row.id)
        ).length;

    const rawEngagement = Array.isArray(engagementRes.data)
      ? (engagementRes.data[0] as OverviewEngagementRow | undefined)
      : (engagementRes.data as OverviewEngagementRow | null);

    return {
      pendingVerifications: pendingVerificationsRes.count ?? 0,
      pendingReceipts: pendingReceiptsRes.count ?? 0,
      activeTechnicians: activeTechRes.count ?? 0,
      expiredSubscriptions: expiredSubsRes.count ?? 0,
      expiringSoonCount,
      expiringSoonDays,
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

/**
 * جلب أحدث الأنشطة وأعلى الصنايعية تفاعلاً للوحة الإدارة بشكل متوازٍ ومعزول الأخطاء
 */
export async function fetchOverviewFeeds(): Promise<OverviewFeeds> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return EMPTY_FEEDS;
  }

  const [recentTechnicians, recentReviews, topEngagedTechnicians] =
    await Promise.all([
      fetchRecentTechnicians(access.supabase),
      fetchRecentReviews(access.supabase),
      fetchTopEngagedTechnicians(access.supabase),
    ]);

  return {
    recentTechnicians,
    recentReviews,
    topEngagedTechnicians,
  };
}
