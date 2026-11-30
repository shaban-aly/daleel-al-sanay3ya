import type { SupabaseClient } from "@supabase/supabase-js";
import { buildEngagementSummary, getCairoDateDaysAgo } from "./analytics";
import type {
  DailyStatRow,
  DashboardAreaOption,
  DashboardCategoryOption,
  DashboardData,
  PublicReviewItem,
  SubscriptionPlan,
  SubscriptionRequestItem,
  TechnicianAreaInfo,
  TechnicianCategoryInfo,
  TechnicianProfile,
} from "./types";
import { computeVisibilityStatus, resolveCurrentPlan } from "./visibility";

const PROFILE_FIELDS =
  "id, user_id, full_name, category_id, area_id, phone, whatsapp, bio, avatar_url, verification_status, rejection_reason, subscription_ends_at, is_active, is_verified, avg_rating, reviews_count, created_at, categories(id, name, slug, is_active), areas(id, name, is_active)";

const CATEGORY_FIELDS = "id, name, slug, technician_title, sort_order";
const AREA_FIELDS = "id, name";
const PLAN_FIELDS =
  "code, name_ar, duration_days, price_egp, is_active, sort_order";
const REQUEST_FIELDS =
  "id, plan_code, requested_days, expected_amount_egp, status, admin_note, created_at, reviewed_at";
const DAILY_STATS_FIELDS =
  "stat_date, views_count, call_clicks, whatsapp_clicks, last_view_at, last_call_at, last_whatsapp_at";
const REVIEW_FIELDS =
  "id, technician_id, reviewer_name, rating, comment, created_at";

function normalizeRelation<T>(raw: unknown): T | null {
  if (!raw || typeof raw !== "object") return null;
  if (Array.isArray(raw)) {
    return (raw[0] as T | undefined) ?? null;
  }
  return raw as T;
}

/**
 * جلب كافة بيانات لوحة الصنايعي باستعلامات صريحة الأعمدة وبدون SELECT *
 */
export async function getDashboardData(
  supabase: SupabaseClient,
  userId: string,
  expiringSoonDays: number = 5
): Promise<DashboardData | null> {
  const { data: rawProfile, error: profileError } = await supabase
    .from("technicians")
    .select(PROFILE_FIELDS)
    .eq("user_id", userId)
    .maybeSingle();

  if (profileError) {
    console.error("[dashboard/queries] Profile query error:", profileError.message);
    throw new Error("تعذر تحميل بيانات الملف الشخصي حالياً.");
  }

  if (!rawProfile) {
    return null;
  }

  const record = rawProfile as Record<string, unknown>;
  const profile: TechnicianProfile = {
    id: String(record.id),
    user_id: String(record.user_id),
    full_name: String(record.full_name),
    category_id: String(record.category_id),
    area_id: String(record.area_id),
    phone: String(record.phone),
    whatsapp: String(record.whatsapp),
    bio: typeof record.bio === "string" ? record.bio : null,
    avatar_url: typeof record.avatar_url === "string" ? record.avatar_url : null,
    verification_status:
      record.verification_status as TechnicianProfile["verification_status"],
    rejection_reason:
      typeof record.rejection_reason === "string"
        ? record.rejection_reason
        : null,
    subscription_ends_at:
      typeof record.subscription_ends_at === "string"
        ? record.subscription_ends_at
        : null,
    is_active: Boolean(record.is_active),
    is_verified: Boolean(record.is_verified),
    avg_rating: Number(record.avg_rating ?? 0),
    reviews_count: Number(record.reviews_count ?? 0),
    created_at: String(record.created_at),
    category: normalizeRelation<TechnicianCategoryInfo>(record.categories),
    area: normalizeRelation<TechnicianAreaInfo>(record.areas),
  };

  const sinceDate = getCairoDateDaysAgo(29);

  const [
    categoriesRes,
    areasRes,
    plansRes,
    requestsRes,
    latestApprovedRes,
    statsRes,
    reviewsRes,
  ] = await Promise.all([
    supabase
      .from("categories")
      .select(CATEGORY_FIELDS)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("areas")
      .select(AREA_FIELDS)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("subscription_plans")
      .select(PLAN_FIELDS)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("subscription_requests")
      .select(REQUEST_FIELDS)
      .eq("technician_id", profile.id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(20),
    supabase
      .from("subscription_requests")
      .select(REQUEST_FIELDS)
      .eq("technician_id", profile.id)
      .eq("status", "approved")
      .order("reviewed_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("technician_daily_stats")
      .select(DAILY_STATS_FIELDS)
      .eq("technician_id", profile.id)
      .gte("stat_date", sinceDate)
      .order("stat_date", { ascending: true }),
    supabase
      .from("public_technician_reviews")
      .select(REVIEW_FIELDS)
      .eq("technician_id", profile.id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(30),
  ]);

  if (
    categoriesRes.error ||
    areasRes.error ||
    plansRes.error ||
    requestsRes.error ||
    latestApprovedRes.error ||
    statsRes.error ||
    reviewsRes.error
  ) {
    console.error("[dashboard/queries] Failed loading dashboard data:", {
      categories: categoriesRes.error?.message,
      areas: areasRes.error?.message,
      plans: plansRes.error?.message,
      requests: requestsRes.error?.message,
      latestApproved: latestApprovedRes.error?.message,
      stats: statsRes.error?.message,
      reviews: reviewsRes.error?.message,
    });
    throw new Error("تعذر تحميل بيانات لوحة التحكم حالياً.");
  }

  const statsRows = (statsRes.data as Partial<DailyStatRow>[] | null) ?? [];
  const engagement = buildEngagementSummary(statsRows);

  const plans = (plansRes.data as SubscriptionPlan[] | null) ?? [];
  const allRequests =
    (requestsRes.data as SubscriptionRequestItem[] | null) ?? [];
  const latestApprovedRequest =
    (latestApprovedRes.data as SubscriptionRequestItem | null) ?? null;
  const requests = allRequests.slice(0, 10);
  const hasPendingRequest = allRequests.some((r) => r.status === "pending");
  const visibility = computeVisibilityStatus(
    profile,
    Date.now(),
    expiringSoonDays
  );
  const currentPlan = resolveCurrentPlan(
    profile,
    visibility,
    allRequests,
    plans,
    latestApprovedRequest
  );

  return {
    profile,
    categories: (categoriesRes.data as DashboardCategoryOption[] | null) ?? [],
    areas: (areasRes.data as DashboardAreaOption[] | null) ?? [],
    plans,
    requests,
    hasPendingRequest,
    engagement,
    reviews: (reviewsRes.data as PublicReviewItem[] | null) ?? [],
    visibility,
    currentPlan,
  };
}
