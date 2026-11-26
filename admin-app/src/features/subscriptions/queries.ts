import { getCachedAdminAccess } from "@/features/auth/queries";
import { buildAvatarUrl } from "@/lib/storage";
import type {
  SubscriptionRequestItem,
  SubscriptionRequestStatus,
} from "./types";

const VALID_SUBSCRIPTION_STATUSES = new Set<string>([
  "pending",
  "approved",
  "rejected",
]);

interface RawCategory {
  name: string;
}

interface RawArea {
  name: string;
}

interface RawTechnician {
  id: string;
  full_name: string;
  phone: string;
  whatsapp: string;
  avatar_url: string | null;
  subscription_ends_at: string | null;
  categories: RawCategory | RawCategory[] | null;
  areas: RawArea | RawArea[] | null;
}

interface RawSubscriptionRow {
  id: string;
  technician_id: string;
  user_id: string;
  receipt_path: string;
  note: string | null;
  plan_code: string | null;
  requested_days: number | null;
  expected_amount_egp: number | null;
  status: SubscriptionRequestStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  technicians: RawTechnician | RawTechnician[] | null;
}

/**
 * استعلام طلبات تجديد الاشتراكات مع بيانات الصنايعي والمهنة والمنطقة وتفاصيل الباقة
 * الترتيب: created_at DESC مع دعم التصفية بحسب الحالة
 */
export async function fetchSubscriptionRequests(
  status?: string
): Promise<SubscriptionRequestItem[]> {
  if (status && status !== "all" && !VALID_SUBSCRIPTION_STATUSES.has(status)) {
    return [];
  }

  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  let query = access.supabase
    .from("subscription_requests")
    .select(
      `
      id,
      technician_id,
      user_id,
      receipt_path,
      note,
      plan_code,
      requested_days,
      expected_amount_egp,
      status,
      admin_note,
      reviewed_by,
      reviewed_at,
      created_at,
      technicians (
        id,
        full_name,
        phone,
        whatsapp,
        avatar_url,
        subscription_ends_at,
        categories (
          name
        ),
        areas (
          name
        )
      )
    `
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1000);

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching subscription requests:", error.message);
    return [];
  }

  if (!data) return [];

  const rawRows = data as unknown as RawSubscriptionRow[];

  return rawRows.map((row) => {
    const rawTech = Array.isArray(row.technicians)
      ? row.technicians[0]
      : row.technicians;

    const rawCat = rawTech
      ? Array.isArray(rawTech.categories)
        ? rawTech.categories[0]
        : rawTech.categories
      : null;

    const rawArea = rawTech
      ? Array.isArray(rawTech.areas)
        ? rawTech.areas[0]
        : rawTech.areas
      : null;

    return {
      id: row.id,
      technician_id: row.technician_id,
      user_id: row.user_id,
      receipt_path: row.receipt_path,
      note: row.note,
      plan_code: row.plan_code ?? null,
      requested_days: row.requested_days ?? null,
      expected_amount_egp: row.expected_amount_egp ?? null,
      status: row.status,
      admin_note: row.admin_note,
      reviewed_by: row.reviewed_by,
      reviewed_at: row.reviewed_at,
      created_at: row.created_at,
      technician_name: rawTech?.full_name || "صنايعي غير معروف",
      technician_phone: rawTech?.phone || "—",
      technician_whatsapp: rawTech?.whatsapp || rawTech?.phone || "—",
      category_name: rawCat?.name || "مهنة غير محددة",
      area_name: rawArea?.name || "منطقة غير محددة",
      technician_avatar_url: rawTech?.avatar_url || null,
      full_avatar_url: buildAvatarUrl(rawTech?.avatar_url),
      subscription_ends_at: rawTech?.subscription_ends_at || null,
    };
  });
}
