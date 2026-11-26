import { getCachedAdminAccess } from "@/features/auth/queries";
import type { Category, Area } from "./types";

export type { Category, Area };

/**
 * استعلام جدول categories بجميع الحالات، مرتباً حسب sort_order ASC, name ASC
 * مع جلب الأعمدة الصريحة وحظر تام لـ SELECT *
 */
export async function fetchCategories(): Promise<Category[]> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  const { data, error } = await access.supabase
    .from("categories")
    .select(
      "id, name, slug, icon, technician_title, plural_title, short_name, is_active, sort_order, created_at"
    )
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .limit(500);

  if (error) {
    console.error("Error fetching categories:", error.message);
    return [];
  }

  return (data as Category[]) || [];
}

/**
 * استعلام جدول areas بجميع الحالات، مرتباً حسب sort_order ASC, name ASC
 * مع جلب الأعمدة الصريحة وحظر تام لـ SELECT *
 */
export async function fetchAreas(): Promise<Area[]> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  const { data, error } = await access.supabase
    .from("areas")
    .select("id, name, slug, is_active, sort_order, created_at")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .limit(500);

  if (error) {
    console.error("Error fetching areas:", error.message);
    return [];
  }

  return (data as Area[]) || [];
}
