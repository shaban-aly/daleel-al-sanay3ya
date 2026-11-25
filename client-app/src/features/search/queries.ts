import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { buildAvatarUrl } from "@/lib/storage";
import { PUBLIC_TECHNICIAN_FIELDS } from "@/features/technicians/queries";
import type { PublicTechnician } from "@/features/technicians/types";
import type {
  SearchData,
  SearchFiltersData,
  SearchTechniciansOptions,
} from "./types";

/**
 * دالة كاش على مستوى الموديول لجلب بيانات الفلاتر (التصنيفات والمناطق النشطة)
 */
const fetchSearchFiltersData = cachedQuery(
  async (): Promise<SearchFiltersData> => {
    try {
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
        console.error("Error fetching search categories:", categoriesRes.error);
      }
      if (areasRes.error) {
        console.error("Error fetching search areas:", areasRes.error);
      }

      return {
        categories: categoriesRes.data || [],
        areas: areasRes.data || [],
      };
    } catch (err) {
      console.error("Unexpected error in getSearchFiltersData:", err);
      return {
        categories: [],
        areas: [],
      };
    }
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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * تحويل قيمة الفلتر (UUID أو slug أو name) إلى معرف سجل نشط مع تنقية مدخلات .or()
 */
async function resolveActiveTaxonomyId(
  supabase: ReturnType<typeof createPublicClient>,
  table: "categories" | "areas",
  rawValue: string
): Promise<string | null> {
  if (UUID_REGEX.test(rawValue)) {
    return rawValue;
  }

  const sanitized = rawValue.replace(/[,()]/g, "").trim();
  if (!sanitized) {
    return null;
  }

  const { data, error } = await supabase
    .from(table)
    .select("id")
    .eq("is_active", true)
    .or(`slug.eq.${sanitized},name.eq.${sanitized}`)
    .maybeSingle();

  if (error) {
    console.error(`Error resolving ${table} filter for search:`, error);
    return null;
  }

  return data?.id ?? null;
}

/**
 * دالة كاش على مستوى الموديول لاستعلام البحث في الفنيين الموثقين
 * تستخدم استعلام صريح للأعمدة وتمنع نهائياً SELECT *
 */
const fetchSearchTechnicians = cachedQuery(
  async (
    query: string,
    category: string,
    area: string,
    sort: string,
    limit: number
  ): Promise<PublicTechnician[]> => {
    try {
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

      // 3. فلتر نص البحث (الاسم، النبذة، المهنة، أو الحي)
      if (query) {
        const sanitized = query.replace(/[,()]/g, " ").replace(/\s+/g, " ");
        if (sanitized) {
          queryBuilder = queryBuilder.or(
            `full_name.ilike.%${sanitized}%,bio.ilike.%${sanitized}%,category_name.ilike.%${sanitized}%,area_name.ilike.%${sanitized}%`
          );
        }
      }

      // ترتيب: أبجدياً بالاسم أو الأعلى تقييماً أو الأحدث أولاً
      if (sort === "name") {
        queryBuilder = queryBuilder
          .order("full_name", { ascending: true })
          .order("id", { ascending: true });
      } else if (sort === "rating") {
        queryBuilder = queryBuilder
          .order("avg_rating", { ascending: false })
          .order("reviews_count", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id", { ascending: false });
      } else {
        queryBuilder = queryBuilder
          .order("created_at", { ascending: false })
          .order("id", { ascending: false });
      }

      const { data, error } = await queryBuilder.limit(Math.min(limit, 1000));

      if (error || !data) {
        console.error("Error searching public technicians:", error);
        return [];
      }

      return data as PublicTechnician[];
    } catch (err) {
      console.error("Unexpected error in searchPublicTechnicians:", err);
      return [];
    }
  },
  ["search", "technicians"],
  {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.areas, CACHE_TAGS.homeFeatured],
  }
);

/**
 * استعلام البحث الشامل في الفنيين الموثقين
 * يقرأ حصراً من View public_technicians
 */
export async function searchPublicTechnicians(
  options: SearchTechniciansOptions
): Promise<PublicTechnician[]> {
  const query = options.query?.trim() || "";
  const category = options.category?.trim() || "";
  const area = options.area?.trim() || "";
  const sort = options.sort || "created_at";
  const limit = Math.min(Math.max(1, options.limit ?? 20), 1000);

  return fetchSearchTechnicians(query, category, area, sort, limit);
}

/**
 * دالة كاش على مستوى الموديول لجلب بيانات البحث المصغرة لنافذة البحث السريع (SearchModal)
 */
const fetchSearchModalData = cachedQuery(
  async (): Promise<SearchData> => {
    try {
      const supabase = createPublicClient();

      const [categoriesRes, areasRes, techniciansRes] = await Promise.all([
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
        supabase
          .from("public_technicians")
          .select(
            "id, full_name, category_id, category_name, area_name, avatar_url"
          )
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(1000),
      ]);

      if (categoriesRes.error) {
        console.error("Error fetching modal categories:", categoriesRes.error);
      }
      if (areasRes.error) {
        console.error("Error fetching modal areas:", areasRes.error);
      }
      if (techniciansRes.error) {
        console.error("Error fetching modal technicians:", techniciansRes.error);
      }

      const categories = categoriesRes.data || [];
      const areas = areasRes.data || [];
      const technicians = techniciansRes.data || [];

      const countsMap = new Map<string, number>();
      for (const t of technicians) {
        if (t.category_id) {
          countsMap.set(t.category_id, (countsMap.get(t.category_id) || 0) + 1);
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
          verified: true,
        })),
      };
    } catch (err) {
      console.error("Unexpected error in getSearchModalData:", err);
      return {
        categories: [],
        areas: [],
        craftsmen: [],
      };
    }
  },
  ["search", "modal-data"],
  {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.areas],
  }
);

/**
 * جلب بيانات البحث المصغرة لنافذة البحث السريع (SearchModal)
 * يقرأ حصراً من public_technicians و categories و areas
 */
export async function getSearchModalData(): Promise<SearchData> {
  return fetchSearchModalData();
}
