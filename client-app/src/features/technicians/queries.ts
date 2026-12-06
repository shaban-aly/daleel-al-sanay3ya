import { createPublicClient } from "@/lib/supabase/public";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { isValidUuid, safeDecodeURIComponent } from "@/lib/utils";
import type { PublicTechnician } from "./types";

export const PUBLIC_TECHNICIAN_FIELDS =
  "id, full_name, category_id, category_name, area_id, area_name, phone, whatsapp, bio, avatar_url, created_at, category_technician_title, category_plural_title, category_short_name, avg_rating, reviews_count, category_slug, is_verified, is_contact_overridden";

/**
 * جلب بيانات فني موثق محدد بالمعرف من الـ View المحمي public_technicians
 * مغلفة بـ cachedQuery مع ربط الكاش بوسم الفني الفردي حصراً لعزل الكاش (Granular Cache Isolation)
 */
export async function getPublicTechnicianById(
  id: string
): Promise<PublicTechnician | null> {
  if (!isValidUuid(id)) return null;

  return cachedQuery(
    async (): Promise<PublicTechnician | null> => {
      const supabase = createPublicClient();

      const { data, error } = await supabase
        .from("public_technicians")
        .select(PUBLIC_TECHNICIAN_FIELDS)
        .eq("id", id)
        .maybeSingle();

      if (error && error.code !== "PGRST116") {
        throw new Error(
          `Failed to fetch public technician by id: ${error.message}`
        );
      }

      if (!data) return null;

      return data as PublicTechnician;
    },
    ["technicians", "by-id", id],
    {
      tags: [CACHE_TAGS.technician(id), CACHE_TAGS.contactOverride],
    }
  )();
}

/**
 * جلب صنايعية مقترحين من نفس المهنة باستثناء الفني الحالي
 * يقرأ حصراً من View public_technicians بأعمدة صريحة، مع إرجاع مصفوفة فارغة عند تعذر الاتصال
 */
export async function getRelatedPublicTechnicians(
  categoryId: string,
  excludeId: string,
  limit = 4,
  categorySlug?: string
): Promise<PublicTechnician[]> {
  if (!isValidUuid(categoryId)) return [];

  const safeExcludeId = excludeId && isValidUuid(excludeId) ? excludeId : "";
  const boundedLimit = Math.min(Math.max(1, limit), 24);
  const decodedSlug = categorySlug ? safeDecodeURIComponent(categorySlug) : "";

  const tags: string[] = decodedSlug
    ? [CACHE_TAGS.category(decodedSlug), CACHE_TAGS.contactOverride]
    : [
        CACHE_TAGS.categories,
        CACHE_TAGS.homeFeatured,
        CACHE_TAGS.contactOverride,
      ];

  const fetchRelated = cachedQuery(
    async (): Promise<PublicTechnician[]> => {
      const supabase = createPublicClient();

      let queryBuilder = supabase
        .from("public_technicians")
        .select(PUBLIC_TECHNICIAN_FIELDS)
        .eq("category_id", categoryId);

      if (safeExcludeId) {
        queryBuilder = queryBuilder.neq("id", safeExcludeId);
      }

      const { data, error } = await queryBuilder
        .order("is_verified", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(boundedLimit);

      if (error) {
        throw new Error(
          `Failed to fetch related public technicians: ${error.message}`
        );
      }

      return (data || []) as PublicTechnician[];
    },
    [
      "technicians",
      "related",
      categoryId,
      safeExcludeId,
      String(boundedLimit),
      decodedSlug || "",
    ],
    { tags }
  );

  try {
    return await fetchRelated();
  } catch (err) {
    console.error("Error in getRelatedPublicTechnicians:", err);
    return [];
  }
}
