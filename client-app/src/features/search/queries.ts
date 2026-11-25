import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { buildAvatarUrl } from "@/lib/storage";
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
          .order("name", { ascending: true }),
        supabase
          .from("areas")
          .select("id, name, slug, sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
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
        .select(
          "id, full_name, category_id, category_name, area_id, area_name, phone, whatsapp, bio, avatar_url, created_at, category_technician_title, category_plural_title, category_short_name, avg_rating, reviews_count"
        );

      // 1. فلتر التصنيف (يدعم slug أو id)
      if (category) {
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            category
          );
        if (isUuid) {
          queryBuilder = queryBuilder.eq("category_id", category);
        } else {
          const { data: catData, error: catError } = await supabase
            .from("categories")
            .select("id")
            .or(`slug.eq.${category},name.eq.${category}`)
            .maybeSingle();

          if (catError) {
            console.error(
              "Error resolving category filter for search:",
              catError
            );
            return [];
          }

          if (!catData?.id) {
            return [];
          }
          queryBuilder = queryBuilder.eq("category_id", catData.id);
        }
      }

      // 2. فلتر المنطقة (يدعم slug أو id أو name)
      if (area) {
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            area
          );
        if (isUuid) {
          queryBuilder = queryBuilder.eq("area_id", area);
        } else {
          const { data: areaData, error: areaError } = await supabase
            .from("areas")
            .select("id")
            .or(`slug.eq.${area},name.eq.${area}`)
            .maybeSingle();

          if (areaError) {
            console.error("Error resolving area filter for search:", areaError);
            return [];
          }

          if (!areaData?.id) {
            return [];
          }
          queryBuilder = queryBuilder.eq("area_id", areaData.id);
        }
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
        queryBuilder = queryBuilder.order("full_name", { ascending: true });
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

      const { data, error } = await queryBuilder.limit(limit);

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
  const limit = options.limit ?? 20;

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
          .order("name", { ascending: true }),
        supabase
          .from("areas")
          .select("name, sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
        supabase
          .from("public_technicians")
          .select(
            "id, full_name, category_id, category_name, area_name, avatar_url"
          )
          .order("created_at", { ascending: false })
          .order("id", { ascending: false }),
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
