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
  try {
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

    if (categoriesRes.error) {
      console.error("Error fetching home categories:", categoriesRes.error);
      return [];
    }

    if (techniciansRes.error) {
      console.warn("Warning fetching technician counts for categories:", techniciansRes.error);
    }

    const categories = categoriesRes.data || [];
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
  } catch (error) {
    console.error("Unexpected error in getHomeCategories:", error);
    return [];
  }
}

/**
 * جلب أحدث الفنيين الموثقين لعرضهم في الصفحة الرئيسية
 */
export async function getHomeFeaturedTechnicians(
  limit = 6
): Promise<PublicTechnician[]> {
  try {
    const supabase = createPublicServerClient();

    const { data, error } = await supabase
      .from("public_technicians")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("Error fetching featured technicians:", error);
      return [];
    }

    return (data || []) as PublicTechnician[];
  } catch (error) {
    console.error("Unexpected error in getHomeFeaturedTechnicians:", error);
    return [];
  }
}

/**
 * جلب إحصائيات الصفحة الرئيسية (عدد الصنايعية الموثقين، المهن، والمناطق)
 */
export async function getHomeStats(): Promise<HomeStats> {
  const fallbackStats: HomeStats = {
    technicians: 0,
    categories: 0,
    areas: 0,
  };

  try {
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

    if (techCountRes.error) console.error("Error fetching tech count:", techCountRes.error);
    if (catCountRes.error) console.error("Error fetching cat count:", catCountRes.error);
    if (areaCountRes.error) console.error("Error fetching area count:", areaCountRes.error);

    return {
      technicians: techCountRes.count ?? 0,
      categories: catCountRes.count ?? 0,
      areas: areaCountRes.count ?? 0,
    };
  } catch (error) {
    console.error("Unexpected error in getHomeStats:", error);
    return fallbackStats;
  }
}
