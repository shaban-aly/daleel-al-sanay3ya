import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { isValidUuid, sanitizePostgrestOrToken } from "@/lib/utils";
import { PUBLIC_TECHNICIAN_FIELDS } from "@/features/technicians/queries";
import { matchesTechnicianQuery } from "@/features/search/lib/search-engine";
import type { Category, CategoryWithCount } from "./types";
import type { PublicTechnician } from "@/features/technicians/types";

const CATEGORY_FIELDS =
  "id, name, slug, icon, technician_title, plural_title, short_name, is_active, sort_order";

interface CategoryCountRow {
  category_id: string;
  technician_count: number;
}

/** جلب جميع المهن والتصنيفات النشطة */
const fetchCategories = cachedQuery(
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

export async function getCategories(): Promise<Category[]> {
  return fetchCategories();
}

/**
 * دالة كاش على مستوى الموديول لجلب المهن مع عدد الفنيين الموثقين
 */
const fetchCategoriesWithCounts = cachedQuery(
  async (): Promise<CategoryWithCount[]> => {
    const supabase = createPublicClient();

    const [categoriesRes, countsRes] = await Promise.all([
      supabase
        .from("categories")
        .select(CATEGORY_FIELDS)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true })
        .limit(200),
      supabase.rpc("get_public_category_counts"),
    ]);

    if (categoriesRes.error) {
      throw new Error(
        `Failed to fetch categories for counts: ${categoriesRes.error.message}`
      );
    }
    if (countsRes.error) {
      throw new Error(
        `Failed to fetch category counts: ${countsRes.error.message}`
      );
    }

    const categories = categoriesRes.data || [];
    const counts = (countsRes.data as CategoryCountRow[] | null) || [];

    const countsMap = new Map<string, number>();
    for (const row of counts) {
      if (row.category_id) {
        countsMap.set(row.category_id, Number(row.technician_count) || 0);
      }
    }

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

  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    // الاحتفاظ بالاسم الأصلي إذا فشل فك التشفير
  }

  const activeCategories = await fetchCategories();
  const matched = activeCategories.find((cat) => cat.slug === decodedSlug);
  if (!matched) {
    return null;
  }

  return fetchCategoryBySlug(matched.slug);
}

async function runCategoryTechniciansQuery(
  categoryId: string,
  areaId: string,
  sort: "recent" | "rating",
  verifiedOnly: boolean,
  boundedLimit: number
): Promise<PublicTechnician[]> {
  const supabase = createPublicClient();

  let queryBuilder = supabase
    .from("public_technicians")
    .select(PUBLIC_TECHNICIAN_FIELDS)
    .eq("category_id", categoryId);

  if (areaId !== "all") {
    queryBuilder = queryBuilder.eq("area_id", areaId);
  }

  if (verifiedOnly) {
    queryBuilder = queryBuilder.eq("is_verified", true);
  }

  if (sort === "rating") {
    queryBuilder = queryBuilder
      .order("avg_rating", { ascending: false })
      .order("is_verified", { ascending: false })
      .order("reviews_count", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
  } else {
    queryBuilder = queryBuilder
      .order("is_verified", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
  }

  const { data, error } = await queryBuilder.limit(boundedLimit);

  if (error) {
    throw new Error(`Failed to fetch category technicians: ${error.message}`);
  }

  return (data || []) as PublicTechnician[];
}

function fetchCategoryTechniciansCached(
  categoryId: string,
  slug: string,
  normalizedAreaId: string,
  sort: "recent" | "rating",
  verifiedOnly: boolean,
  boundedLimit: number
): Promise<PublicTechnician[]> {
  const tags: string[] = slug
    ? [CACHE_TAGS.category(slug)]
    : [CACHE_TAGS.categories];

  return cachedQuery(
    async (): Promise<PublicTechnician[]> =>
      runCategoryTechniciansQuery(
        categoryId,
        normalizedAreaId,
        sort,
        verifiedOnly,
        boundedLimit
      ),
    [
      "category",
      "technicians",
      categoryId,
      slug || "",
      normalizedAreaId,
      sort,
      verifiedOnly ? "verified" : "all",
      String(boundedLimit),
    ],
    {
      tags,
    }
  )();
}

/**
 * جلب صنايعية التصنيف الموثقين مع دعم فلاتر المنطقة والبحث والترتيب
 * يقرأ حصراً من View public_technicians بأعمدة صريحة، ويطابق النص العربي في الذاكرة دون تخزين مفاتيح كاش لـ ?q=
 */
export async function getCategoryTechnicians(options: {
  categoryId: string;
  categorySlug?: string;
  areaId?: string;
  query?: string;
  sort?: "recent" | "rating" | string;
  verifiedOnly?: boolean;
  limit?: number;
}): Promise<PublicTechnician[]> {
  const { categoryId, areaId = "all", query = "", limit = 100 } = options;
  const verifiedOnly = Boolean(options.verifiedOnly);

  if (!isValidUuid(categoryId)) return [];

  const normalizedAreaId = areaId.trim() || "all";
  if (normalizedAreaId !== "all" && !isValidUuid(normalizedAreaId)) {
    return [];
  }

  const sanitizedQuery = sanitizePostgrestOrToken(query.trim().slice(0, 100));
  const sort: "recent" | "rating" =
    options.sort === "rating" ? "rating" : "recent";
  const boundedLimit = Math.min(Math.max(1, limit), 500);

  const activeCategories = await fetchCategories();
  const matchedCategory = activeCategories.find((cat) => cat.id === categoryId);
  if (!matchedCategory) return [];

  let slug = options.categorySlug || matchedCategory.slug;
  if (slug) {
    try {
      slug = decodeURIComponent(slug);
    } catch {
      // الاحتفاظ بالنص الأصلي
    }
  }

  if (normalizedAreaId !== "all") {
    const availableAreas = await getCategoryAvailableAreas(categoryId, slug);
    if (!availableAreas.some((area) => area.id === normalizedAreaId)) {
      return [];
    }
  }

  if (sanitizedQuery === "") {
    return fetchCategoryTechniciansCached(
      categoryId,
      slug,
      normalizedAreaId,
      sort,
      verifiedOnly,
      boundedLimit
    );
  }

  const candidates = await fetchCategoryTechniciansCached(
    categoryId,
    slug,
    normalizedAreaId,
    sort,
    verifiedOnly,
    1000
  );

  return candidates
    .filter((tech) =>
      matchesTechnicianQuery(
        sanitizedQuery,
        tech.full_name,
        tech.bio,
        tech.category_name,
        tech.area_name
      )
    )
    .slice(0, boundedLimit);
}

/**
 * جلب المناطق المتوفرة التي يوجد بها صنايعية موثقون في هذا التصنيف
 */
export async function getCategoryAvailableAreas(
  categoryId: string,
  categorySlug?: string
): Promise<{ id: string; name: string }[]> {
  if (!isValidUuid(categoryId)) return [];

  const activeCategories = await fetchCategories();
  const matchedCategory = activeCategories.find((cat) => cat.id === categoryId);
  if (!matchedCategory) return [];

  let decodedSlug = categorySlug || matchedCategory.slug;
  if (decodedSlug) {
    try {
      decodedSlug = decodeURIComponent(decodedSlug);
    } catch {
      // الاحتفاظ بالنص الأصلي
    }
  }

  const tags: string[] = decodedSlug
    ? [CACHE_TAGS.category(decodedSlug), CACHE_TAGS.areas]
    : [CACHE_TAGS.categories, CACHE_TAGS.areas];

  return cachedQuery(
    async (): Promise<{ id: string; name: string }[]> => {
      const supabase = createPublicClient();

      const { data, error } = await supabase.rpc(
        "get_category_available_areas",
        { p_category_id: categoryId }
      );

      if (error) {
        throw new Error(
          `Failed to fetch available areas for category: ${error.message}`
        );
      }

      return ((data as { id: string; name: string }[] | null) || []).map(
        (item) => ({
          id: item.id,
          name: item.name,
        })
      );
    },
    ["category", "available-areas", categoryId, decodedSlug || ""],
    {
      tags,
    }
  )();
}
