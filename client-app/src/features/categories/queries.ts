import { createPublicServerClient } from "@/lib/supabase/server";
import type { Category, CategoryWithCount } from "./types";
import type { PublicTechnician } from "@/features/technicians/types";

/**
 * جلب جميع المهن والتصنيفات النشطة
 */
export async function getCategories(): Promise<Category[]> {
  try {
    const supabase = createPublicServerClient();

    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, icon, is_active, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error || !data) {
      console.error("Error fetching categories:", error);
      return [];
    }

    return data;
  } catch (err) {
    console.error("Unexpected error in getCategories:", err);
    return [];
  }
}

/**
 * جلب جميع المهن مع عدد الفنيين الموثقين في كل مهنة
 */
export async function getCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  try {
    const supabase = createPublicServerClient();

    const [categoriesRes, techniciansRes] = await Promise.all([
      supabase
        .from("categories")
        .select("id, name, slug, icon, is_active, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("public_technicians")
        .select("category_id"),
    ]);

    if (categoriesRes.error) {
      console.error("Error fetching categories for counts:", categoriesRes.error);
    }
    if (techniciansRes.error) {
      console.error("Error fetching technicians for counts:", techniciansRes.error);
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
  } catch (err) {
    console.error("Unexpected error in getCategoriesWithCounts:", err);
    return [];
  }
}

/**
 * جلب بيانات تصنيف محدد بواسطة الـ slug
 */
export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  if (!slug) return null;

  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {}

  try {
    const supabase = createPublicServerClient();

    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, icon, is_active, sort_order")
      .eq("slug", decodedSlug)
      .eq("is_active", true)
      .single();

    if (error || !data) {
      if (error && error.code !== "PGRST116") {
        console.error("Error fetching category by slug:", error);
      }
      return null;
    }

    return data;
  } catch (err) {
    console.error("Unexpected error in getCategoryBySlug:", err);
    return null;
  }
}

/**
 * جلب صنايعية التصنيف الموثقين مع دعم فلاتر المنطقة والبحث
 * يقرأ حصراً من View public_technicians
 */
export async function getCategoryTechnicians(options: {
  categoryId: string;
  areaId?: string;
  query?: string;
  limit?: number;
}): Promise<PublicTechnician[]> {
  const { categoryId, areaId, query, limit = 20 } = options;
  if (!categoryId) return [];

  try {
    const supabase = createPublicServerClient();

    let queryBuilder = supabase
      .from("public_technicians")
      .select("*")
      .eq("category_id", categoryId);

    if (areaId && areaId !== "all") {
      queryBuilder = queryBuilder.eq("area_id", areaId);
    }

    if (query && query.trim()) {
      queryBuilder = queryBuilder.ilike("full_name", `%${query.trim()}%`);
    }

    const { data, error } = await queryBuilder
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) {
      console.error("Error fetching category technicians:", error);
      return [];
    }

    return data as PublicTechnician[];
  } catch (err) {
    console.error("Unexpected error in getCategoryTechnicians:", err);
    return [];
  }
}

/**
 * جلب المناطق المتوفرة التي يوجد بها صنايعية موثقون في هذا التصنيف
 */
export async function getCategoryAvailableAreas(
  categoryId: string
): Promise<{ id: string; name: string }[]> {
  if (!categoryId) return [];

  try {
    const supabase = createPublicServerClient();

    const { data, error } = await supabase
      .from("public_technicians")
      .select("area_id, area_name")
      .eq("category_id", categoryId);

    if (error || !data) {
      console.error("Error fetching available areas for category:", error);
      return [];
    }

    const areasMap = new Map<string, string>();
    for (const item of data) {
      if (item.area_id && item.area_name) {
        areasMap.set(item.area_id, item.area_name);
      }
    }

    return Array.from(areasMap.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "ar"));
  } catch (err) {
    console.error("Unexpected error in getCategoryAvailableAreas:", err);
    return [];
  }
}

/**
 * جلب جميع الفنيين الموثقين التابعين لمهنة معينة (دالة توافقية)
 */
export async function getTechniciansByCategory(
  categoryId: string
): Promise<PublicTechnician[]> {
  try {
    return await getCategoryTechnicians({ categoryId });
  } catch (err) {
    console.error("Unexpected error in getTechniciansByCategory:", err);
    return [];
  }
}
