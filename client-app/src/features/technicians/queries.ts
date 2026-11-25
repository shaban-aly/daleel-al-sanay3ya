import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import type { PublicTechnician } from "./types";

export const PUBLIC_TECHNICIAN_FIELDS =
  "id, full_name, category_id, category_name, area_id, area_name, phone, whatsapp, bio, avatar_url, created_at, category_technician_title, category_plural_title, category_short_name, avg_rating, reviews_count";

/**
 * جلب بيانات فني موثق محدد بالمعرف من الـ View المحمي public_technicians
 * مغلفة بـ cachedQuery مع ربط الكاش بوسم الفني الفردي حصراً لعزل الكاش (Granular Cache Isolation)
 */
export async function getPublicTechnicianById(
  id: string
): Promise<PublicTechnician | null> {
  if (!id) return null;

  return cachedQuery(
    async (): Promise<PublicTechnician | null> => {
      try {
        const supabase = createPublicClient();

        const { data, error } = await supabase
          .from("public_technicians")
          .select(PUBLIC_TECHNICIAN_FIELDS)
          .eq("id", id)
          .maybeSingle();

        if (error) {
          console.error("Error fetching public technician by id:", error);
          return null;
        }

        if (!data) return null;

        return data as PublicTechnician;
      } catch (err) {
        console.error("Unexpected error in getPublicTechnicianById:", err);
        return null;
      }
    },
    ["technicians", "by-id", id],
    {
      tags: [CACHE_TAGS.technician(id)],
    }
  )();
}

/**
 * جلب إجمالي عدد الصنايعية الموثقين في الدليل العام
 * دالة كاش على مستوى الموديول لتفادي الاستعلامات المتكررة
 */
export const getPublicTechniciansCount = cachedQuery(
  async (): Promise<number> => {
    try {
      const supabase = createPublicClient();

      const { count, error } = await supabase
        .from("public_technicians")
        .select("id", { count: "exact", head: true });

      if (error || count === null) {
        if (error) {
          console.error("Error fetching public technicians count:", error);
        }
        return 0;
      }

      return count;
    } catch (err) {
      console.error("Unexpected error in getPublicTechniciansCount:", err);
      return 0;
    }
  },
  ["technicians", "count"],
  {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.homeFeatured],
  }
);

/**
 * دالة كاش على مستوى الموديول لجلب صنايعية مقترحين من نفس المهنة
 */
const fetchRelatedPublicTechnicians = cachedQuery(
  async (
    categoryId: string,
    excludeId: string,
    limit: number
  ): Promise<PublicTechnician[]> => {
    try {
      const supabase = createPublicClient();

      let queryBuilder = supabase
        .from("public_technicians")
        .select(PUBLIC_TECHNICIAN_FIELDS)
        .eq("category_id", categoryId);

      if (excludeId) {
        queryBuilder = queryBuilder.neq("id", excludeId);
      }

      const { data, error } = await queryBuilder
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(limit);

      if (error || !data) {
        if (error) {
          console.error("Error fetching related public technicians:", error);
        }
        return [];
      }

      return data as PublicTechnician[];
    } catch (err) {
      console.error("Unexpected error in getRelatedPublicTechnicians:", err);
      return [];
    }
  },
  ["technicians", "related"],
  {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.homeFeatured],
  }
);

/**
 * جلب صنايعية مقترحين من نفس المهنة باستثناء الفني الحالي
 * يقرأ حصراً من View public_technicians بأعمدة صريحة
 */
export async function getRelatedPublicTechnicians(
  categoryId: string,
  excludeId: string,
  limit = 4
): Promise<PublicTechnician[]> {
  if (!categoryId) return [];
  return fetchRelatedPublicTechnicians(
    categoryId,
    excludeId,
    Math.min(Math.max(1, limit), 24)
  );
}
