import { createPublicServerClient } from "@/lib/supabase/server";
import { buildAvatarUrl } from "@/lib/storage";
import type { PublicTechnician } from "@/features/technicians/types";
import type {
  SearchData,
  SearchFiltersData,
  SearchTechniciansOptions,
} from "./types";

/**
 * جلب بيانات الفلاتر (التصنيفات والمناطق النشطة)
 */
export async function getSearchFiltersData(): Promise<SearchFiltersData> {
  try {
    const supabase = createPublicServerClient();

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
}

/**
 * استعلام البحث الشامل في الفنيين الموثقين
 * يقرأ حصراً من View public_technicians
 */
export async function searchPublicTechnicians(
  options: SearchTechniciansOptions
): Promise<PublicTechnician[]> {
  try {
    const { query, category, area, sort, limit = 20 } = options;
    const supabase = createPublicServerClient();

    let queryBuilder = supabase.from("public_technicians").select("*");

    // 1. فلتر التصنيف (يدعم slug أو id)
    if (category && category.trim()) {
      const catVal = category.trim();
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          catVal
        );
      if (isUuid) {
        queryBuilder = queryBuilder.eq("category_id", catVal);
      } else {
        const { data: catData, error: catError } = await supabase
          .from("categories")
          .select("id")
          .or(`slug.eq.${catVal},name.eq.${catVal}`)
          .maybeSingle();

        if (catError) {
          console.error("Error resolving category filter for search:", catError);
        }

        if (catData?.id) {
          queryBuilder = queryBuilder.eq("category_id", catData.id);
        }
      }
    }

    // 2. فلتر المنطقة (يدعم slug أو id أو name)
    if (area && area.trim()) {
      const areaVal = area.trim();
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          areaVal
        );
      if (isUuid) {
        queryBuilder = queryBuilder.eq("area_id", areaVal);
      } else {
        const { data: areaData, error: areaError } = await supabase
          .from("areas")
          .select("id")
          .or(`slug.eq.${areaVal},name.eq.${areaVal}`)
          .maybeSingle();

        if (areaError) {
          console.error("Error resolving area filter for search:", areaError);
        }

        if (areaData?.id) {
          queryBuilder = queryBuilder.eq("area_id", areaData.id);
        }
      }
    }

    // 3. فلتر نص البحث (الاسم، النبذة، المهنة، أو الحي)
    if (query && query.trim()) {
      const sanitized = query.trim().replace(/[,()]/g, " ").replace(/\s+/g, " ");
      if (sanitized) {
        queryBuilder = queryBuilder.or(
          `full_name.ilike.%${sanitized}%,bio.ilike.%${sanitized}%,category_name.ilike.%${sanitized}%,area_name.ilike.%${sanitized}%`
        );
      }
    }

    // ترتيب: أبجدياً بالاسم أو الأحدث أولاً
    if (sort === "name") {
      queryBuilder = queryBuilder.order("full_name", { ascending: true });
    } else {
      queryBuilder = queryBuilder.order("created_at", { ascending: false });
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
}

/**
 * جلب بيانات البحث المصغرة لنافذة البحث السريع (SearchModal)
 * يقرأ حصراً من public_technicians و categories و areas
 */
export async function getSearchModalData(): Promise<SearchData> {
  try {
    const supabase = createPublicServerClient();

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
        .order("created_at", { ascending: false }),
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
}
