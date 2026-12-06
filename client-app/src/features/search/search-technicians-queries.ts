import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { isValidUuid, sanitizePostgrestOrToken } from "@/lib/utils";
import { PUBLIC_TECHNICIAN_FIELDS } from "@/features/technicians/queries";
import type { PublicTechnician } from "@/features/technicians/types";
import { matchesTechnicianQuery } from "./lib/search-engine";
import { getSearchFiltersData } from "./search-filters-queries";
import type { SearchTechniciansOptions } from "./types";

/**
 * تحويل قيمة الفلتر (UUID أو slug أو name) إلى معرف سجل نشط مع تنقية مدخلات .or()
 */
async function resolveActiveTaxonomyId(
  supabase: ReturnType<typeof createPublicClient>,
  table: "categories" | "areas",
  rawValue: string
): Promise<string | null> {
  if (isValidUuid(rawValue)) {
    return rawValue;
  }

  const token = sanitizePostgrestOrToken(rawValue);
  if (!token) {
    return null;
  }

  const { data, error } = await supabase
    .from(table)
    .select("id")
    .eq("is_active", true)
    .or(`slug.eq."${token}",name.eq."${token}"`)
    .maybeSingle();

  if (error) {
    throw new Error(`Error resolving ${table} filter: ${error.message}`);
  }

  return data?.id ?? null;
}

async function runSearchTechniciansQuery(
  category: string,
  area: string,
  sort: string,
  verifiedOnly: boolean,
  limit: number
): Promise<PublicTechnician[]> {
  const supabase = createPublicClient();

  let queryBuilder = supabase
    .from("public_technicians")
    .select(PUBLIC_TECHNICIAN_FIELDS);

  if (category) {
    const categoryId = await resolveActiveTaxonomyId(
      supabase,
      "categories",
      category
    );
    if (!categoryId) return [];
    queryBuilder = queryBuilder.eq("category_id", categoryId);
  }

  if (area) {
    const areaId = await resolveActiveTaxonomyId(supabase, "areas", area);
    if (!areaId) return [];
    queryBuilder = queryBuilder.eq("area_id", areaId);
  }

  if (verifiedOnly) {
    queryBuilder = queryBuilder.eq("is_verified", true);
  }

  // ترتيب: أبجدياً بالاسم أو الأعلى تقييماً أو الأحدث أولاً (مع أولوية الموثقين)
  if (sort === "name") {
    queryBuilder = queryBuilder
      .order("full_name", { ascending: true })
      .order("is_verified", { ascending: false })
      .order("id", { ascending: true });
  } else if (sort === "rating") {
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

  const { data, error } = await queryBuilder.limit(Math.min(limit, 1000));

  if (error) {
    throw new Error(`Failed to search public technicians: ${error.message}`);
  }

  return (data || []) as PublicTechnician[];
}

/**
 * دالة كاش على مستوى الموديول لاستعلام البحث بدون نص حر (query === "")
 */
const fetchSearchTechniciansCached = cachedQuery(
  async (
    category: string,
    area: string,
    sort: string,
    verifiedOnly: boolean,
    limit: number
  ): Promise<PublicTechnician[]> =>
    runSearchTechniciansQuery(category, area, sort, verifiedOnly, limit),
  ["search", "technicians"],
  {
    tags: [
      CACHE_TAGS.categories,
      CACHE_TAGS.areas,
      CACHE_TAGS.homeFeatured,
      CACHE_TAGS.contactOverride,
    ],
  }
);

/**
 * استعلام البحث الشامل في الفنيين المعتمدين
 * يقرأ حصراً من View public_technicians، ويجلب مجموعة المرشحين المخزنة ثم يطابق النص العربي في الذاكرة دون إنشاء مفاتيح كاش لـ ?q=
 */
export async function searchPublicTechnicians(
  options: SearchTechniciansOptions
): Promise<PublicTechnician[]> {
  const rawQuery = (options.query ?? "").trim().slice(0, 100);
  const sanitizedQuery = sanitizePostgrestOrToken(rawQuery);
  const category = (options.category ?? "").trim().slice(0, 100);
  const area = (options.area ?? "").trim().slice(0, 100);
  const sort =
    options.sort === "name" || options.sort === "rating"
      ? options.sort
      : "created_at";
  const verifiedOnly = Boolean(options.verifiedOnly);
  const limit = Math.min(Math.max(1, options.limit ?? 20), 1000);

  let resolvedCategory = "";
  let resolvedArea = "";

  if (category || area) {
    const filtersData = await getSearchFiltersData();

    if (category) {
      const token = sanitizePostgrestOrToken(category);
      const matchedCat = filtersData.categories.find(
        (c) =>
          c.id === category ||
          c.slug === category ||
          c.name === category ||
          (Boolean(token) && (c.slug === token || c.name === token))
      );
      if (!matchedCat) return [];
      resolvedCategory = matchedCat.id;
    }

    if (area) {
      const token = sanitizePostgrestOrToken(area);
      const matchedArea = filtersData.areas.find(
        (a) =>
          a.id === area ||
          a.slug === area ||
          a.name === area ||
          (Boolean(token) && (a.slug === token || a.name === token))
      );
      if (!matchedArea) return [];
      resolvedArea = matchedArea.id;
    }
  }

  if (sanitizedQuery === "") {
    return fetchSearchTechniciansCached(
      resolvedCategory,
      resolvedArea,
      sort,
      verifiedOnly,
      limit
    );
  }

  const candidates = await fetchSearchTechniciansCached(
    resolvedCategory,
    resolvedArea,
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
    .slice(0, limit);
}
