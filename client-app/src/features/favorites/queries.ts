import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import type { PublicTechnician } from "./types";

/**
 * الأعمدة المصرح بها حصراً من View public_technicians (حظر تام لـ SELECT *)
 */
const PUBLIC_TECHNICIAN_FIELDS =
  "id, full_name, category_id, category_name, area_id, area_name, phone, whatsapp, bio, avatar_url, created_at, category_technician_title, category_plural_title, category_short_name, avg_rating, reviews_count";

/**
 * جلب بيانات الفنيين المحددين بمجموعة معرفات من View public_technicians
 * استعلام عام وعديم الحالة ومغلف بـ cachedQuery مع ربط الكاش بوسوم الفنيين الفردية
 */
export async function getPublicTechniciansByIds(
  ids: string[]
): Promise<PublicTechnician[]> {
  if (!Array.isArray(ids) || ids.length === 0) {
    return [];
  }

  // تصفية المعرفات الصالحة بحد أقصى 100 معرف وترتيبها لضمان ثبات مفتاح الكاش
  const validIds = Array.from(
    new Set(ids.filter((id) => typeof id === "string" && id.trim().length > 0))
  ).slice(0, 100);

  if (validIds.length === 0) {
    return [];
  }

  const sortedIds = validIds.sort();

  return cachedQuery(
    async (): Promise<PublicTechnician[]> => {
      const supabase = createPublicClient();

      const { data, error } = await supabase
        .from("public_technicians")
        .select(PUBLIC_TECHNICIAN_FIELDS)
        .in("id", sortedIds);

      if (error) {
        console.error("Error fetching public technicians by ids:", error);
        throw new Error(
          `Failed to fetch favorite technicians: ${error.message}`
        );
      }

      if (!data) return [];

      return data as PublicTechnician[];
    },
    ["favorites", "by-ids", sortedIds.join(",")],
    {
      tags: sortedIds.map((id) => CACHE_TAGS.technician(id)),
      revalidate: 86400,
    }
  )();
}
