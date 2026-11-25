import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import type { CategoryWithCount } from "@/features/categories/types";
import type { PublicTechnician } from "@/features/technicians/types";
import type { HomeStats } from "./types";

/**
 * دالة كاش على مستوى الموديول لجلب التصنيفات النشطة مع أعداد الفنيين الموثقين
 */
const fetchHomeCategories = cachedQuery(
  async (limit: number): Promise<CategoryWithCount[]> => {
    try {
      const supabase = createPublicClient();

      const [categoriesRes, techniciansRes] = await Promise.all([
        supabase
          .from("categories")
          .select("id, name, slug, icon, is_active, sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true })
          .limit(limit),
        supabase.from("public_technicians").select("category_id"),
      ]);

      if (categoriesRes.error) {
        console.error("Error fetching home categories:", categoriesRes.error);
        return [];
      }

      if (techniciansRes.error) {
        console.warn(
          "Warning fetching technician counts for categories:",
          techniciansRes.error
        );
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
    } catch (error) {
      console.error("Unexpected error in getHomeCategories:", error);
      return [];
    }
  },
  ["home", "categories"],
  {
    tags: [CACHE_TAGS.categories],
  }
);

/**
 * جلب أبرز التصنيفات والمهن المعروضة في الصفحة الرئيسية مع أعداد الفنيين الموثقين
 */
export async function getHomeCategories(
  limit = 24
): Promise<CategoryWithCount[]> {
  return fetchHomeCategories(limit);
}

/**
 * دالة كاش على مستوى الموديول لجلب أحدث الفنيين الموثقين
 */
const fetchHomeFeaturedTechnicians = cachedQuery(
  async (limit: number): Promise<PublicTechnician[]> => {
    try {
      const supabase = createPublicClient();

      const { data, error } = await supabase
        .from("public_technicians")
        .select(
          "id, full_name, category_id, category_name, area_id, area_name, phone, whatsapp, bio, avatar_url, created_at, category_technician_title, category_plural_title, category_short_name, avg_rating, reviews_count"
        )
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(limit);

      if (error) {
        console.error("Error fetching featured technicians:", error);
        return [];
      }

      return (data || []) as PublicTechnician[];
    } catch (error) {
      console.error("Unexpected error in getHomeFeaturedTechnicians:", error);
      return [];
    }
  },
  ["home", "featured-technicians"],
  {
    tags: [CACHE_TAGS.homeFeatured],
  }
);

/**
 * جلب أحدث الفنيين الموثقين لعرضهم في الصفحة الرئيسية
 * يستعلم حصراً عن الأعمدة المطلوبة للعرض (ممنوع SELECT *)
 */
export async function getHomeFeaturedTechnicians(
  limit = 6
): Promise<PublicTechnician[]> {
  return fetchHomeFeaturedTechnicians(limit);
}

const fallbackStats: HomeStats = {
  technicians: 0,
  categories: 0,
  areas: 0,
};

/**
 * جلب إحصائيات الصفحة الرئيسية (عدد الصنايعية الموثقين، المهن، والمناطق)
 * معرفة على مستوى الموديول عبر cachedQuery مع شمول وسم المناطق
 */
export const getHomeStats = cachedQuery(
  async (): Promise<HomeStats> => {
    try {
      const supabase = createPublicClient();

      const [techCountRes, catCountRes, areaCountRes] = await Promise.all([
        supabase
          .from("public_technicians")
          .select("id", { count: "exact", head: true }),
        supabase
          .from("categories")
          .select("id", { count: "exact", head: true })
          .eq("is_active", true),
        supabase
          .from("areas")
          .select("id", { count: "exact", head: true })
          .eq("is_active", true),
      ]);

      if (techCountRes.error)
        console.error("Error fetching tech count:", techCountRes.error);
      if (catCountRes.error)
        console.error("Error fetching cat count:", catCountRes.error);
      if (areaCountRes.error)
        console.error("Error fetching area count:", areaCountRes.error);

      return {
        technicians: techCountRes.count ?? 0,
        categories: catCountRes.count ?? 0,
        areas: areaCountRes.count ?? 0,
      };
    } catch (error) {
      console.error("Unexpected error in getHomeStats:", error);
      return fallbackStats;
    }
  },
  ["home", "stats"],
  {
    tags: [CACHE_TAGS.homeFeatured, CACHE_TAGS.categories, CACHE_TAGS.areas],
  }
);

export interface SitemapCategoryEntry {
  slug: string;
  created_at: string;
}

export interface SitemapTechnicianEntry {
  id: string;
  created_at: string;
}

export interface SitemapEntries {
  categories: SitemapCategoryEntry[];
  technicians: SitemapTechnicianEntry[];
}

/**
 * جلب روابط خريطة الموقع مباشرة بدون cachedQuery لتفادي حد 2MB الخاص بـ unstable_cache
 */
export async function getSitemapEntries(): Promise<SitemapEntries> {
  try {
    const supabase = createPublicClient();

    const [categoriesRes, techniciansRes] = await Promise.all([
      supabase
        .from("categories")
        .select("slug, created_at")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .limit(5000),
      supabase
        .from("public_technicians")
        .select("id, created_at")
        .order("created_at", { ascending: false })
        .limit(5000),
    ]);

    if (categoriesRes.error) {
      console.error("Error fetching sitemap categories:", categoriesRes.error);
    }

    if (techniciansRes.error) {
      console.error("Error fetching sitemap technicians:", techniciansRes.error);
    }

    return {
      categories: (categoriesRes.data || []) as SitemapCategoryEntry[],
      technicians: (techniciansRes.data || []) as SitemapTechnicianEntry[],
    };
  } catch (error) {
    console.error("Unexpected error in getSitemapEntries:", error);
    return {
      categories: [],
      technicians: [],
    };
  }
}
