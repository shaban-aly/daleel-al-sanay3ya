import { createPublicServerClient } from "@/lib/supabase/server";
import type { CategoryWithCount } from "@/features/categories/types";
import type { PublicTechnician } from "@/features/technicians/types";
import type { HomeStats } from "./types";

/**
 * جلب أبرز التصنيفات والمهن المعروضة في الصفحة الرئيسية مع أعداد الفنيين الموثقين
 */
export async function getHomeCategories(
  limit = 24
): Promise<CategoryWithCount[]> {
  const supabase = createPublicServerClient();

  const [categoriesRes, techniciansRes] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, icon, is_active, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true })
      .limit(limit),
    supabase
      .from("public_technicians")
      .select("category_id"),
  ]);

  if (categoriesRes.error || !categoriesRes.data) {
    console.error("Error fetching home categories:", categoriesRes.error);
    return [];
  }

  const categories = categoriesRes.data;
  const technicians = techniciansRes.data || [];

  const countsMap = new Map<string, number>();
  for (const t of technicians) {
    if (t.category_id) {
      countsMap.set(t.category_id, (countsMap.get(t.category_id) || 0) + 1);
    }
  }

  return categories.map((cat) => ({
    ...cat,
    count: countsMap.get(cat.id) || 0,
  }));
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
