import { getCachedAdminAccess } from "@/features/auth/queries";
import { getExpiringSoonDaysSetting } from "@/features/settings/queries";
import { getSignedUrl, buildAvatarUrl } from "@/lib/storage";
import type { TechnicianListItem, VerificationStatus } from "./types";

export type { TechnicianListItem, VerificationStatus } from "./types";

const VALID_VERIFICATION_STATUSES = new Set<string>([
  "pending",
  "approved",
  "rejected",
]);

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * دالة مساعدة لحساب الأيام المتبقية وحالة الاشتراك
 */
export function calculateDaysRemaining(endsAt: string | null): {
  daysRemaining: number | null;
  isActive: boolean;
} {
  if (!endsAt) {
    return { daysRemaining: null, isActive: false };
  }
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end)) {
    return { daysRemaining: null, isActive: false };
  }
  const now = Date.now();
  const diffMs = end - now;
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return {
    daysRemaining: days,
    isActive: diffMs > 0,
  };
}

interface RawCategory {
  name: string;
  slug: string | null;
  sort_order: number | null;
}

interface RawArea {
  name: string;
  slug: string | null;
}

interface RawTechnicianRow {
  id: string;
  user_id: string | null;
  full_name: string;
  category_id: string;
  area_id: string;
  phone: string;
  whatsapp: string;
  bio: string | null;
  avatar_url: string | null;
  id_card_path: string | null;
  verification_status: VerificationStatus;
  is_verified: boolean;
  bypass_contact_override: boolean;
  rejection_reason: string | null;
  subscription_ends_at: string | null;
  last_expiry_reminder_at: string | null;
  is_active: boolean;
  avg_rating: number | string | null;
  reviews_count: number;
  created_at: string;
  updated_at: string;
  categories: RawCategory | RawCategory[] | null;
  areas: RawArea | RawArea[] | null;
}

interface RawTechnicianStatsRow {
  technician_id: string;
  views_30d: number | string | null;
  contact_clicks_30d: number | string | null;
  total_views: number | string | null;
  total_contact_clicks: number | string | null;
}

/**
 * استعلام جدول technicians مع ربط المهن والمناطق وإحصائيات التفاعل والإيصالات المعلقة
 * يدعم التصفية حسب الحالة: pending, approved, rejected, expiring, all
 */
export async function fetchTechnicians(
  status?: string,
  expiringSoonDays?: number
): Promise<TechnicianListItem[]> {
  if (
    status &&
    status !== "all" &&
    status !== "expiring" &&
    !VALID_VERIFICATION_STATUSES.has(status)
  ) {
    return [];
  }

  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const resolvedExpiringDays =
    status === "expiring"
      ? typeof expiringSoonDays === "number" &&
        Number.isFinite(expiringSoonDays) &&
        expiringSoonDays > 0
        ? Math.floor(expiringSoonDays)
        : await getExpiringSoonDaysSetting()
      : null;
  const expiringCutoffIso =
    resolvedExpiringDays !== null
      ? new Date(now + resolvedExpiringDays * DAY_MS).toISOString()
      : null;

  let techQuery = access.supabase
    .from("technicians")
    .select(
      `
      id,
      user_id,
      full_name,
      category_id,
      area_id,
      phone,
      whatsapp,
      bio,
      avatar_url,
      id_card_path,
      verification_status,
      is_verified,
      bypass_contact_override,
      rejection_reason,
      subscription_ends_at,
      last_expiry_reminder_at,
      is_active,
      avg_rating,
      reviews_count,
      created_at,
      updated_at,
      categories (
        name,
        slug,
        sort_order
      ),
      areas (
        name,
        slug
      )
    `
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1000);

  if (status === "expiring" && expiringCutoffIso) {
    techQuery = techQuery
      .eq("verification_status", "approved")
      .eq("is_active", true)
      .gt("subscription_ends_at", nowIso)
      .lte("subscription_ends_at", expiringCutoffIso);
  } else if (status && status !== "all") {
    techQuery = techQuery.eq("verification_status", status);
  }

  const [techRes, statsRes, pendingReceiptsRes] = await Promise.all([
    techQuery,
    access.supabase.rpc("admin_list_technician_stats"),
    access.supabase
      .from("subscription_requests")
      .select("technician_id")
      .eq("status", "pending")
      .limit(1000),
  ]);

  if (techRes.error) {
    console.error("Error fetching technicians:", techRes.error.message);
    return [];
  }

  if (statsRes.error) {
    console.error("Error fetching technician stats:", statsRes.error.message);
  }

  if (pendingReceiptsRes.error) {
    console.error(
      "Error fetching pending subscription receipts:",
      pendingReceiptsRes.error.message
    );
  }

  if (!techRes.data) return [];

  const statsMap = new Map<
    string,
    {
      views_30d: number;
      contact_clicks_30d: number;
      total_views: number;
      total_contact_clicks: number;
    }
  >();

  if (Array.isArray(statsRes.data)) {
    for (const row of statsRes.data as RawTechnicianStatsRow[]) {
      if (!row?.technician_id) continue;
      statsMap.set(row.technician_id, {
        views_30d: Number(row.views_30d ?? 0) || 0,
        contact_clicks_30d: Number(row.contact_clicks_30d ?? 0) || 0,
        total_views: Number(row.total_views ?? 0) || 0,
        total_contact_clicks: Number(row.total_contact_clicks ?? 0) || 0,
      });
    }
  }

  const pendingTechIds = new Set<string>();
  if (Array.isArray(pendingReceiptsRes.data)) {
    for (const row of pendingReceiptsRes.data) {
      if (row?.technician_id) {
        pendingTechIds.add(row.technician_id);
      }
    }
  }

  const rawRows = techRes.data as unknown as RawTechnicianRow[];
  const filteredRows =
    status === "expiring"
      ? rawRows.filter((item) => !pendingTechIds.has(item.id))
      : rawRows;

  return filteredRows.map((item) => {
    const rawCat = Array.isArray(item.categories)
      ? item.categories[0]
      : item.categories;
    const rawArea = Array.isArray(item.areas)
      ? item.areas[0]
      : item.areas;

    const { daysRemaining, isActive } = calculateDaysRemaining(
      item.subscription_ends_at
    );
    const stats = statsMap.get(item.id);

    return {
      id: item.id,
      user_id: item.user_id,
      full_name: item.full_name,
      category_id: item.category_id,
      category_name: rawCat?.name || "مهنة غير محددة",
      category_slug: rawCat?.slug || null,
      category_sort_order: rawCat?.sort_order ?? 999,
      area_id: item.area_id,
      area_name: rawArea?.name || "منطقة غير محددة",
      area_slug: rawArea?.slug || null,
      phone: item.phone,
      whatsapp: item.whatsapp,
      bio: item.bio,
      avatar_url: item.avatar_url,
      full_avatar_url: buildAvatarUrl(item.avatar_url),
      id_card_path: item.id_card_path,
      verification_status: item.verification_status,
      is_verified: Boolean(item.is_verified),
      bypass_contact_override: Boolean(item.bypass_contact_override),
      rejection_reason: item.rejection_reason,
      subscription_ends_at: item.subscription_ends_at,
      last_expiry_reminder_at: item.last_expiry_reminder_at ?? null,
      has_pending_receipt: pendingTechIds.has(item.id),
      is_active: item.is_active,
      avg_rating: Number(item.avg_rating ?? 0) || 0,
      reviews_count: Number(item.reviews_count ?? 0) || 0,
      views_30d: stats?.views_30d ?? 0,
      contact_clicks_30d: stats?.contact_clicks_30d ?? 0,
      total_views: stats?.total_views ?? 0,
      total_contact_clicks: stats?.total_contact_clicks ?? 0,
      created_at: item.created_at,
      updated_at: item.updated_at,
      days_remaining: daysRemaining,
      is_subscription_active: isActive,
    };
  });
}

/**
 * دالة مساعدة لجلب رابط مؤقت لمعاينة صورة بطاقة الرقم القومي
 * الصلاحية: 300 ثانية
 */
export async function getTechnicianIdCardUrl(
  idCardPath: string | null
): Promise<string | null> {
  if (!idCardPath) return null;
  const access = await getCachedAdminAccess();
  if (!access.ok) return null;
  return getSignedUrl("id-cards", idCardPath, 300, access.supabase);
}
