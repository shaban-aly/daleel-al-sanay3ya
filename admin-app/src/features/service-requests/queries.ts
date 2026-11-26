import { getCachedAdminAccess } from "@/features/auth/queries";
import type {
  PreferredTimeOption,
  ServiceRequestItem,
  ServiceRequestStatus,
} from "./types";

interface RawServiceRequestRow {
  id: string;
  reference_code: string;
  client_name: string;
  client_phone: string;
  category_id: string | null;
  custom_category: string | null;
  area_id: string | null;
  description: string | null;
  preferred_time: PreferredTimeOption;
  status: ServiceRequestStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  categories: { name: string } | { name: string }[] | null;
  areas: { name: string } | { name: string }[] | null;
}

function pickRelationName(
  rel: { name: string } | { name: string }[] | null | undefined
): string | null {
  if (!rel) return null;
  const item = Array.isArray(rel) ? rel[0] : rel;
  return item?.name ?? null;
}

/**
 * جلب طلبات توفير الفنيين مرتبة من الأحدث للأقدم
 */
export async function fetchServiceRequests(): Promise<ServiceRequestItem[]> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  const { data, error } = await access.supabase
    .from("service_requests")
    .select(
      "id, reference_code, client_name, client_phone, category_id, custom_category, area_id, description, preferred_time, status, admin_note, reviewed_by, reviewed_at, created_at, updated_at, categories(name), areas(name)"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(500);

  if (error) {
    console.error("Error fetching service requests:", error.message);
    return [];
  }

  const rows = (data ?? []) as unknown as RawServiceRequestRow[];

  return rows.map((row) => ({
    id: row.id,
    reference_code: row.reference_code,
    client_name: row.client_name,
    client_phone: row.client_phone,
    category_id: row.category_id,
    category_name: pickRelationName(row.categories),
    custom_category: row.custom_category,
    area_id: row.area_id,
    area_name: pickRelationName(row.areas),
    description: row.description,
    preferred_time: row.preferred_time,
    status: row.status,
    admin_note: row.admin_note,
    reviewed_by: row.reviewed_by,
    reviewed_at: row.reviewed_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}
