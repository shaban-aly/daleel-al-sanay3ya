import { createPublicServerClient } from "@/lib/supabase/server";
import type { Category } from "@/features/categories/types";
import type { PublicTechnician } from "@/features/technicians/types";
import type { HomeStats } from "./types";

/**
 * جلب أبرز التصنيفات والمهن المعروضة في الصفحة الرئيسية
 */
export async function getHomeCategories(limit = 12): Promise<Category[]> {
  const supabase = createPublicServerClient();

  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, icon, is_active, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .limit(limit);

  if (error || !data) {
    console.error("Error fetching home categories:", error);
    return [];
  }

  return data;
}

/**
 * جلب أحدث الفنيين الموثقين لعرضهم في الصفحة الرئيسية
 */
export async function getHomeFeaturedTechnicians(
  limit = 6
): Promise<PublicTechnician[]> {
  const supabase = createPublicServerClient();

  const { data, error } = await supabase
    .from("public_technicians")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    console.error("Error fetching featured technicians:", error);
    return [];
  }

  return data as PublicTechnician[];
}

/**
 * جلب إحصائيات الصفحة الرئيسية (عدد الصنايعية الموثقين، المهن، والمناطق)
 */
export async function getHomeStats(): Promise<HomeStats> {
  const supabase = createPublicServerClient();

  const [techCountRes, catCountRes, areaCountRes] = await Promise.all([
    supabase
      .from("public_technicians")
      .select("*", { count: "exact", head: true }),
    supabase
      .from("categories")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("areas")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true),
  ]);

  return {
    technicians: techCountRes.count ?? 0,
    categories: catCountRes.count ?? 0,
    areas: areaCountRes.count ?? 0,
  };
}
