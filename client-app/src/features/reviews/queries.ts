import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import type { PublicReview } from "./types";

const PUBLIC_REVIEW_FIELDS =
  "id, technician_id, rating, comment, created_at, updated_at, reviewer_name";

/**
 * جلب التقييمات المنشورة لصنايعي محدد من View public_technician_reviews
 * يستخدم العميل العام عديم الحالة + cachedQuery بوسم technician:<id>
 */
export async function fetchTechnicianReviews(
  technicianId: string
): Promise<PublicReview[]> {
  if (!technicianId) return [];

  return cachedQuery(
    async (): Promise<PublicReview[]> => {
      try {
        const supabase = createPublicClient();

        const { data, error } = await supabase
          .from("public_technician_reviews")
          .select(PUBLIC_REVIEW_FIELDS)
          .eq("technician_id", technicianId)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(50);

        if (error || !data) {
          if (error) {
            console.error("Error fetching technician reviews:", error);
          }
          return [];
        }

        return data as PublicReview[];
      } catch (err) {
        console.error("Unexpected error in fetchTechnicianReviews:", err);
        return [];
      }
    },
    ["reviews", "by-technician", technicianId],
    {
      tags: [CACHE_TAGS.technician(technicianId)],
      revalidate: 86400,
    }
  )();
}
