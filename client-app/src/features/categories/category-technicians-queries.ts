import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import {
  isValidUuid,
  safeDecodeURIComponent,
  sanitizePostgrestOrToken,
} from "@/lib/utils";
import { PUBLIC_TECHNICIAN_FIELDS } from "@/features/technicians/queries";
import { matchesTechnicianQuery } from "@/features/search/lib/search-engine";
import type { PublicTechnician } from "@/features/technicians/types";
import { fetchCategories } from "./taxonomy-queries";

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
    ? [CACHE_TAGS.category(slug), CACHE_TAGS.contactOverride]
    : [CACHE_TAGS.categories, CACHE_TAGS.contactOverride];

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

  const slug = safeDecodeURIComponent(
    options.categorySlug || matchedCategory.slug
  );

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

  const decodedSlug = safeDecodeURIComponent(
    categorySlug || matchedCategory.slug
  );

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
