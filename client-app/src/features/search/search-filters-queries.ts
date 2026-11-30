import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { buildAvatarUrl } from "@/lib/storage";
import { getPublicCategoryCounts } from "@/features/categories/category-counts";
import type { SearchData, SearchFiltersData } from "./types";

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
 * دالة كاش على مستوى الموديول لجلب بيانات البحث المصغرة لنافذة البحث السريع (SearchModal)
 */
const fetchSearchModalData = cachedQuery(
  async (): Promise<SearchData> => {
    const supabase = createPublicClient();

    const [categoriesRes, areasRes, countsMap, techniciansRes] =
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
        getPublicCategoryCounts(),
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
    if (techniciansRes.error) {
      throw new Error(
        `Failed to fetch modal technicians: ${techniciansRes.error.message}`
      );
    }

    const categories = categoriesRes.data || [];
    const areas = areasRes.data || [];
    const technicians = techniciansRes.data || [];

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
