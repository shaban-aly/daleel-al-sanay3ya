import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { buildAvatarUrl } from "@/lib/storage";
import {
  escapePostgrestLike,
  isValidUuid,
  sanitizePostgrestOrToken,
} from "@/lib/utils";
import { PUBLIC_TECHNICIAN_FIELDS } from "@/features/technicians/queries";
import type { PublicTechnician } from "@/features/technicians/types";
import type {
  SearchData,
  SearchFiltersData,
  SearchTechniciansOptions,
} from "./types";

interface CategoryCountRow {
  category_id: string;
  technician_count: number;
}

/**
 * دالة كاش على مستوى الموديول لجلب بيانات الفلاتر (التصنيفات والمناطق النشطة)
 */
const fetchSearchFiltersData = cachedQuery(
  async (): Promise<SearchFiltersData> => {
    const supabase = createPublicClient();

    const [categoriesRes, areasRes] = await Promise.all([
      supabase
        .from("categories")
        .select("id, name, slug, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true })
        .limit(200),
      supabase
        .from("areas")
        .select("id, name, slug, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true })
        .limit(500),
    ]);

    if (categoriesRes.error) {
      throw new Error(
        `Failed to fetch search categories: ${categoriesRes.error.message}`
      );
    }
    if (areasRes.error) {
      throw new Error(
        `Failed to fetch search areas: ${areasRes.error.message}`
      );
    }

    return {
      categories: categoriesRes.data || [],
      areas: areasRes.data || [],
    };
  },
  ["search", "filters-data"],
  {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.areas],
  }
);

/**
 * جلب بيانات الفلاتر (التصنيفات والمناطق النشطة)
 */
export async function getSearchFiltersData(): Promise<SearchFiltersData> {
  return fetchSearchFiltersData();
}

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
  sanitizedQuery: string,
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

  // 3. فلتر نص البحث (الاسم، النبذة، المهنة، أو الحي)
  if (sanitizedQuery) {
    const escaped = escapePostgrestLike(sanitizedQuery);
    queryBuilder = queryBuilder.or(
      `full_name.ilike.%${escaped}%,bio.ilike.%${escaped}%,category_name.ilike.%${escaped}%,area_name.ilike.%${escaped}%`
    );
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
    runSearchTechniciansQuery("", category, area, sort, verifiedOnly, limit),
  ["search", "technicians"],
  {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.areas, CACHE_TAGS.homeFeatured],
  }
);

/**
 * استعلام البحث الشامل في الفنيين المعتمدين
 * يقرأ حصراً من View public_technicians، ويستخدم الكاش فقط عند غياب نص البحث الحر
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

  if (sanitizedQuery === "") {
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

    return fetchSearchTechniciansCached(
      resolvedCategory,
      resolvedArea,
      sort,
      verifiedOnly,
      limit
    );
  }

  return runSearchTechniciansQuery(
    sanitizedQuery,
    category,
    area,
    sort,
    verifiedOnly,
    limit
  );
}

/**
 * دالة كاش على مستوى الموديول لجلب بيانات البحث المصغرة لنافذة البحث السريع (SearchModal)
 */
const fetchSearchModalData = cachedQuery(
  async (): Promise<SearchData> => {
    const supabase = createPublicClient();

    const [categoriesRes, areasRes, countsRes, techniciansRes] =
      await Promise.all([
        supabase
          .from("categories")
          .select("id, name, slug, icon, sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true })
          .limit(200),
        supabase
          .from("areas")
          .select("name, sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true })
          .limit(500),
        supabase.rpc("get_public_category_counts"),
        supabase
          .from("public_technicians")
          .select("id, full_name, category_name, area_name, avatar_url, is_verified")
          .order("is_verified", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(1000),
      ]);

    if (categoriesRes.error) {
      throw new Error(
        `Failed to fetch modal categories: ${categoriesRes.error.message}`
      );
    }
    if (areasRes.error) {
      throw new Error(`Failed to fetch modal areas: ${areasRes.error.message}`);
    }
    if (countsRes.error) {
      throw new Error(
        `Failed to fetch modal category counts: ${countsRes.error.message}`
      );
    }
    if (techniciansRes.error) {
      throw new Error(
        `Failed to fetch modal technicians: ${techniciansRes.error.message}`
      );
    }

    const categories = categoriesRes.data || [];
    const areas = areasRes.data || [];
    const counts = (countsRes.data as CategoryCountRow[] | null) || [];
    const technicians = techniciansRes.data || [];

    const countsMap = new Map<string, number>();
    for (const row of counts) {
      if (row.category_id) {
        countsMap.set(row.category_id, Number(row.technician_count) || 0);
      }
    }

    return {
      categories: categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        icon: c.icon || "",
        sort_order: c.sort_order,
        count: countsMap.get(c.id) || 0,
      })),
      areas: areas.map((a) => a.name),
      craftsmen: technicians.map((t) => ({
        id: t.id,
        name: t.full_name,
        slug: t.id,
        category: t.category_name || "",
        area: t.area_name || "",
        image: buildAvatarUrl(t.avatar_url) || "",
        verified: Boolean(t.is_verified),
      })),
    };
  },
  ["search", "modal-data"],
  {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.areas, CACHE_TAGS.homeFeatured],
  }
);

/**
 * جلب بيانات البحث المصغرة لنافذة البحث السريع (SearchModal)
 * يقرأ حصراً من public_technicians و categories و areas
 */
export async function getSearchModalData(): Promise<SearchData> {
  return fetchSearchModalData();
}
