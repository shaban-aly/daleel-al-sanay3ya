import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { PUBLIC_TECHNICIAN_FIELDS } from "@/features/technicians/queries";
import type { CategoryWithCount } from "@/features/categories/types";
import type { PublicTechnician } from "@/features/technicians/types";
import type { HomeStats } from "./types";

interface CategoryCountRow {
  category_id: string;
  technician_count: number;
}

/**
 * دالة كاش على مستوى الموديول لجلب التصنيفات النشطة مع أعداد الفنيين الموثقين
 */
const fetchHomeCategories = cachedQuery(
  async (limit: number): Promise<CategoryWithCount[]> => {
    const supabase = createPublicClient();

    const [categoriesRes, countsRes] = await Promise.all([
      supabase
        .from("categories")
        .select("id, name, slug, icon, is_active, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true })
        .limit(limit),
      supabase.rpc("get_public_category_counts"),
    ]);

    if (categoriesRes.error) {
      throw new Error(
        `Failed to fetch home categories: ${categoriesRes.error.message}`
      );
    }

    if (countsRes.error) {
      throw new Error(
        `Failed to fetch home category counts: ${countsRes.error.message}`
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
  return fetchHomeCategories(Math.min(Math.max(1, limit), 100));
}

/**
 * دالة كاش على مستوى الموديول لجلب أحدث الفنيين الموثقين
 */
const fetchHomeFeaturedTechnicians = cachedQuery(
  async (limit: number): Promise<PublicTechnician[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("public_technicians")
      .select(PUBLIC_TECHNICIAN_FIELDS)
      .order("is_verified", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch featured technicians: ${error.message}`);
    }

    return (data || []) as PublicTechnician[];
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
  return fetchHomeFeaturedTechnicians(Math.min(Math.max(1, limit), 50));
}

const fallbackStats: HomeStats = {
  technicians: 0,
  categories: 0,
  areas: 0,
};

/**
 * دالة كاش داخلية لإحصائيات الصفحة الرئيسية — ترمي خطأ عند فشل الاستعلام لتفادي تسميم الكاش
 */
const fetchHomeStats = cachedQuery(
  async (): Promise<HomeStats> => {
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

    if (techCountRes.error) {
      throw new Error(
        `Failed to fetch tech count: ${techCountRes.error.message}`
      );
    }
    if (catCountRes.error) {
      throw new Error(
        `Failed to fetch cat count: ${catCountRes.error.message}`
      );
    }
    if (areaCountRes.error) {
      throw new Error(
        `Failed to fetch area count: ${areaCountRes.error.message}`
      );
    }

    return {
      technicians: techCountRes.count ?? 0,
      categories: catCountRes.count ?? 0,
      areas: areaCountRes.count ?? 0,
    };
  },
  ["home", "stats"],
  {
    tags: [CACHE_TAGS.homeFeatured, CACHE_TAGS.categories, CACHE_TAGS.areas],
  }
);

/**
 * جلب إحصائيات الصفحة الرئيسية مع تراجع آمن دون تخزين الفشل في الكاش
 */
export async function getHomeStats(): Promise<HomeStats> {
  try {
    return await fetchHomeStats();
  } catch (error) {
    console.error("Error fetching home stats:", error);
    return fallbackStats;
  }
}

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
