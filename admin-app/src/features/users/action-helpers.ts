import type { AdminSupabaseClient } from "@/features/auth/queries";
import {
  buildTechnicianCacheTags,
  extractRelationSlug,
} from "@/lib/cache-tags";

export const MAX_BAN_REASON_LENGTH = 500;
export const SOFT_PURGE_REASON = "تم حذف الحساب وتطهير بياناته إدارياً";
export const SOFT_PURGE_NAME = "مستخدم محذوف";

export const NON_CLIENT_ACTION_ERROR =
  "لا يمكن تطبيق إجراءات العملاء على حساب إداري أو حساب صنايعي";

/**
 * تحديد سبب فشل التحديث عندما لا يعود سجل العميل من الاستعلام
 */
export async function resolveMissingOrDeletedClientError(
  supabase: AdminSupabaseClient,
  userId: string,
  expectedBanned?: boolean
): Promise<string> {
  const { data: existing, error } = await supabase
    .from("client_profiles")
    .select("is_deleted, is_banned")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Error checking client profile state:", error.message);
    return "تعذر التحقق من بيانات العميل، يرجى المحاولة مرة أخرى";
  }

  if (!existing) {
    return "ملف العميل غير موجود";
  }

  if (existing.is_deleted) {
    return "لا يمكن تعديل حساب تم حذفه وتطهيره بالفعل";
  }

  if (expectedBanned === false && existing.is_banned) {
    return "هذا الحساب محظور بالفعل";
  }

  if (expectedBanned === true && !existing.is_banned) {
    return "هذا الحساب غير محظور حالياً";
  }

  return "تعذر تحديث بيانات العميل، يرجى المحاولة مرة أخرى";
}

/**
 * تجميع وسوم الكاش المتأثرة بتقييمات العميل المنشورة عبر استعلام متداخل واحد
 */
export async function collectClientReviewRevalidationTags(
  supabase: AdminSupabaseClient,
  userId: string
): Promise<string[]> {
  const { data: reviews, error } = await supabase
    .from("technician_reviews")
    .select("technician_id, technicians(categories(slug))")
    .eq("user_id", userId)
    .eq("status", "published")
    .limit(1000);

  if (error) {
    console.error(
      "Error collecting client review revalidation tags:",
      error.message
    );
    return ["home:featured"];
  }

  if (!reviews || reviews.length === 0) {
    return [];
  }

  const tags = new Set<string>();
  for (const row of reviews) {
    const techTags = buildTechnicianCacheTags(
      row.technician_id ?? "",
      extractRelationSlug(row.technicians),
      { includeListings: true, includeCategoriesTaxonomy: false }
    );
    for (const tag of techTags) {
      tags.add(tag);
    }
  }

  return Array.from(tags);
}
