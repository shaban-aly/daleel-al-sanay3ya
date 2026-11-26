import { getCachedAdminAccess } from "@/features/auth/queries";
import { getSignedUrl, buildAvatarUrl } from "@/lib/storage";

export type VerificationStatus = "pending" | "approved" | "rejected";

const VALID_VERIFICATION_STATUSES = new Set<string>([
  "pending",
  "approved",
  "rejected",
]);

export interface TechnicianListItem {
  id: string;
  user_id: string | null;
  full_name: string;
  category_id: string;
  category_name: string;
  category_slug: string | null;
  category_sort_order: number;
  area_id: string;
  area_name: string;
  area_slug: string | null;
  phone: string;
  whatsapp: string;
  bio: string | null;
  avatar_url: string | null;
  full_avatar_url: string | null;
  id_card_path: string | null;
  verification_status: VerificationStatus;
  rejection_reason: string | null;
  subscription_ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  days_remaining: number | null;
  is_subscription_active: boolean;
}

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
  rejection_reason: string | null;
  subscription_ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  categories: RawCategory | RawCategory[] | null;
  areas: RawArea | RawArea[] | null;
}

/**
 * استعلام جدول technicians مع ربط المهن والمناطق وترتيب تنازلي
 * يدعم التصفية حسب حالة التوثيق: pending, approved, rejected, all
 */
export async function fetchTechnicians(
  status?: string
): Promise<TechnicianListItem[]> {
  if (status && status !== "all" && !VALID_VERIFICATION_STATUSES.has(status)) {
    return [];
  }

  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  let query = access.supabase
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
      rejection_reason,
      subscription_ends_at,
      is_active,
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

  if (status && status !== "all") {
    query = query.eq("verification_status", status);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching technicians:", error.message);
    return [];
  }

  if (!data) return [];

  const rawRows = data as unknown as RawTechnicianRow[];

  return rawRows.map((item) => {
    const rawCat = Array.isArray(item.categories)
      ? item.categories[0]
      : item.categories;
    const rawArea = Array.isArray(item.areas)
      ? item.areas[0]
      : item.areas;

    const { daysRemaining, isActive } = calculateDaysRemaining(
      item.subscription_ends_at
    );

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
      rejection_reason: item.rejection_reason,
      subscription_ends_at: item.subscription_ends_at,
      is_active: item.is_active,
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
