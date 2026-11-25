import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import type { Category, CategoryWithCount } from "./types";
import type { PublicTechnician } from "@/features/technicians/types";

/**
 * دالة كاش على مستوى الموديول لجلب جميع المهن والتصنيفات النشطة
 */
const fetchCategories = cachedQuery(
  async (): Promise<Category[]> => {
    try {
      const supabase = createPublicClient();

      const { data, error } = await supabase
        .from("categories")
        .select(
          "id, name, slug, icon, technician_title, plural_title, short_name, is_active, sort_order"
        )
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
  },
  ["categories", "all"],
  {
    tags: [CACHE_TAGS.categories],
  }
);

/**
 * جلب جميع المهن والتصنيفات النشطة
 */
export async function getCategories(): Promise<Category[]> {
  return fetchCategories();
}

/**
 * دالة كاش على مستوى الموديول لجلب المهن مع عدد الفنيين الموثقين
 */
const fetchCategoriesWithCounts = cachedQuery(
  async (): Promise<CategoryWithCount[]> => {
    try {
      const supabase = createPublicClient();

      const [categoriesRes, techniciansRes] = await Promise.all([
        supabase
          .from("categories")
          .select(
            "id, name, slug, icon, technician_title, plural_title, short_name, is_active, sort_order"
          )
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
        supabase.from("public_technicians").select("category_id"),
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
      try {
        const supabase = createPublicClient();

        const { data, error } = await supabase
          .from("categories")
          .select(
            "id, name, slug, icon, technician_title, plural_title, short_name, is_active, sort_order"
          )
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

  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    // الاحتفاظ بالاسم الأصلي إذا فشل فك التشفير
  }

  return fetchCategoryBySlug(decodedSlug);
}

/**
 * جلب صنايعية التصنيف الموثقين مع دعم فلاتر المنطقة والبحث
 * يقرأ حصراً من View public_technicians بأعمدة صريحة ويربط الكاش بالوسم الحبيبي للمهنة
 */
export async function getCategoryTechnicians(options: {
  categoryId: string;
  categorySlug?: string;
  areaId?: string;
  query?: string;
  limit?: number;
}): Promise<PublicTechnician[]> {
  const { categoryId, areaId = "all", query = "", limit = 100 } = options;
  if (!categoryId) return [];

  let slug = options.categorySlug;
  if (!slug) {
    try {
      const supabase = createPublicClient();
      const { data: cat } = await supabase
        .from("categories")
        .select("slug")
        .eq("id", categoryId)
        .maybeSingle();
      if (cat?.slug) {
        slug = cat.slug;
      }
    } catch {
      // تجاوز الخطأ واستخدام الوسم العام
    }
  }

  if (slug) {
    try {
      slug = decodeURIComponent(slug);
    } catch {
      // الاحتفاظ بالنص الأصلي
    }
  }

  const tags: string[] = [CACHE_TAGS.categories];
  if (slug) {
    tags.push(CACHE_TAGS.category(slug));
  }

  return cachedQuery(
    async (): Promise<PublicTechnician[]> => {
      try {
        const supabase = createPublicClient();

        let queryBuilder = supabase
          .from("public_technicians")
          .select(
            "id, full_name, category_id, category_name, area_id, area_name, phone, whatsapp, bio, avatar_url, created_at, category_technician_title, category_plural_title, category_short_name, avg_rating, reviews_count"
          )
          .eq("category_id", categoryId);

        if (areaId && areaId !== "all") {
          queryBuilder = queryBuilder.eq("area_id", areaId);
        }

        if (query && query.trim()) {
          queryBuilder = queryBuilder.ilike("full_name", `%${query.trim()}%`);
        }

        const { data, error } = await queryBuilder
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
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
    },
    [
      "category",
      "technicians",
      categoryId,
      slug || "",
      areaId,
      query.trim(),
      String(limit),
    ],
    {
      tags,
    }
  )();
}

/**
 * دالة كاش على مستوى الموديول لجلب المناطق المتوفرة في تصنيف معين
 */
const fetchCategoryAvailableAreas = cachedQuery(
  async (categoryId: string): Promise<{ id: string; name: string }[]> => {
    try {
      const supabase = createPublicClient();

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
  },
  ["category", "available-areas"],
  {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.areas],
  }
);

/**
 * جلب المناطق المتوفرة التي يوجد بها صنايعية موثقون في هذا التصنيف
 */
export async function getCategoryAvailableAreas(
  categoryId: string
): Promise<{ id: string; name: string }[]> {
  if (!categoryId) return [];
  return fetchCategoryAvailableAreas(categoryId);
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
