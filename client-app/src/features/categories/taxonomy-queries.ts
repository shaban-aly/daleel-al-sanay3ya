import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { safeDecodeURIComponent } from "@/lib/utils";
import { getPublicCategoryCounts } from "./category-counts";
import type { Category, CategoryWithCount } from "./types";

const CATEGORY_FIELDS =
  "id, name, slug, icon, technician_title, plural_title, short_name, is_active, sort_order";

/** جلب جميع المهن والتصنيفات النشطة */
export const fetchCategories = cachedQuery(
  async (): Promise<Category[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("categories")
      .select(CATEGORY_FIELDS)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true })
      .limit(200);

    if (error) {
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }

    return data || [];
  },
  ["categories", "all"],
  { tags: [CACHE_TAGS.categories] }
);

/**
 * دالة كاش على مستوى الموديول لجلب المهن مع عدد الفنيين الموثقين
 */
const fetchCategoriesWithCounts = cachedQuery(
  async (): Promise<CategoryWithCount[]> => {
    const supabase = createPublicClient();

    const [categoriesRes, countsMap] = await Promise.all([
      supabase
        .from("categories")
        .select(CATEGORY_FIELDS)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true })
        .limit(200),
      getPublicCategoryCounts(),
    ]);

    if (categoriesRes.error) {
      throw new Error(
        `Failed to fetch categories for counts: ${categoriesRes.error.message}`
      );
    }

    const categories = categoriesRes.data || [];

    return categories.map((cat) => ({
      ...cat,
      count: countsMap.get(cat.id) || 0,
    }));
  },
  ["categories", "with-counts"],
  {
    tags: [CACHE_TAGS.categories],
  }
);

/**
 * جلب جميع المهن مع عدد الفنيين الموثقين في كل مهنة
 */
export async function getCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  return fetchCategoriesWithCounts();
}

/**
 * دالة كاش لجلب بيانات تصنيف محدد بواسطة الـ slug مع ربط الكاش بوسم التصنيف الحبيبي
 */
function fetchCategoryBySlug(decodedSlug: string): Promise<Category | null> {
  return cachedQuery(
    async (): Promise<Category | null> => {
      const supabase = createPublicClient();

      const { data, error } = await supabase
        .from("categories")
        .select(CATEGORY_FIELDS)
        .eq("slug", decodedSlug)
        .eq("is_active", true)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          return null;
        }
        throw new Error(`Failed to fetch category by slug: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return data;
    },
    ["category", "by-slug", decodedSlug],
    {
      tags: [CACHE_TAGS.category(decodedSlug), CACHE_TAGS.categories],
    }
  )();
}

/**
 * جلب بيانات تصنيف محدد بواسطة الـ slug
 */
export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  if (!slug) return null;

  const decodedSlug = safeDecodeURIComponent(slug);
  const activeCategories = await fetchCategories();
  const matched = activeCategories.find((cat) => cat.slug === decodedSlug);
  if (!matched) {
    return null;
  }

  return fetchCategoryBySlug(matched.slug);
}
