import { createPublicServerClient } from "@/lib/supabase/server";
import type { Category, CategoryWithCount } from "./types";
import type { PublicTechnician } from "@/features/technicians/types";

/**
 * جلب جميع المهن والتصنيفات النشطة
 */
export async function getCategories(): Promise<Category[]> {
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
}

/**
 * جلب جميع المهن مع عدد الفنيين الموثقين في كل مهنة
 */
export async function getCategoriesWithCounts(): Promise<CategoryWithCount[]> {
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
}

/**
 * جلب بيانات تصنيف محدد بواسطة الـ slug
 */
export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  if (!slug) return null;

  const supabase = createPublicServerClient();

  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, icon, is_active, sort_order")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

/**
 * جلب جميع الفنيين الموثقين التابعين لمهنة معينة
 */
export async function getTechniciansByCategory(
  categoryId: string
): Promise<PublicTechnician[]> {
  if (!categoryId) return [];

  const supabase = createPublicServerClient();

  const { data, error } = await supabase
    .from("public_technicians")
    .select("*")
    .eq("category_id", categoryId)
    .order("created_at", { ascending: false });

  if (error || !data) {
    console.error("Error fetching technicians for category:", error);
    return [];
  }

  return data as PublicTechnician[];
}
