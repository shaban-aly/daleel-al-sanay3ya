import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import type { PublicReview, RatingBreakdownRow } from "./types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PUBLIC_REVIEW_FIELDS =
  "id, technician_id, rating, comment, created_at, updated_at, reviewer_name";

/**
 * جلب التقييمات المنشورة لصنايعي محدد من View public_technician_reviews
 * يستخدم العميل العام عديم الحالة + cachedQuery بوسم technician:<id>
 * ويرمي الخطأ عند فشل الاستعلام لمنع تخزين أخطاء قاعدة البيانات المؤقتة في الكاش.
 */
export async function fetchTechnicianReviews(
  technicianId: string
): Promise<PublicReview[]> {
  if (!technicianId || !UUID_REGEX.test(technicianId)) return [];

  return cachedQuery(
    async (): Promise<PublicReview[]> => {
      const supabase = createPublicClient();

      const { data, error } = await supabase
        .from("public_technician_reviews")
        .select(PUBLIC_REVIEW_FIELDS)
        .eq("technician_id", technicianId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(50);

      if (error) {
        console.error("Error fetching technician reviews:", error);
        throw new Error(error.message);
      }

      return (data ?? []) as PublicReview[];
    },
    ["reviews", "by-technician", technicianId],
    {
      tags: [CACHE_TAGS.technician(technicianId)],
      revalidate: 86400,
    }
  )();
}

/**
 * جلب التوزيع الدقيق لعدد التقييمات حسب النجوم (1..5) من قاعدة البيانات مباشرة
 * عبر دالة get_technician_rating_breakdown مع عزل الكاش بوسم technician:<id>.
 */
export async function fetchTechnicianRatingBreakdown(
  technicianId: string
): Promise<RatingBreakdownRow[]> {
  if (!technicianId || !UUID_REGEX.test(technicianId)) return [];

  return cachedQuery(
    async (): Promise<RatingBreakdownRow[]> => {
      const supabase = createPublicClient();

      const { data, error } = await supabase.rpc(
        "get_technician_rating_breakdown",
        { p_technician_id: technicianId }
      );

      if (error) {
        console.error("Error fetching technician rating breakdown:", error);
        throw new Error(error.message);
      }

      if (!Array.isArray(data)) return [];

      return data.map((row: { rating: number; review_count: number }) => ({
        rating: Number(row.rating),
        review_count: Number(row.review_count),
      }));
    },
    ["reviews", "breakdown", technicianId],
    {
      tags: [CACHE_TAGS.technician(technicianId)],
      revalidate: 86400,
    }
  )();
}
