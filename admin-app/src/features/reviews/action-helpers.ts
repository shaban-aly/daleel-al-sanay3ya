import type { AdminSupabaseClient } from "@/features/auth/queries";
import type { ReviewStatus } from "./types";

export const MAX_REASON_LENGTH = 500;
export const VALID_REVIEW_STATUSES: ReadonlyArray<ReviewStatus> = [
  "published",
  "hidden",
];

/**
 * تجميع وسوم الكاش الواجب إبطالها عند تعديل أو حذف تقييم صنايعي
 */
export function buildReviewCacheTags(
  technicianId: string,
  categorySlug: string | null
): string[] {
  const tags = new Set<string>([`technician:${technicianId}`, "home:featured"]);
  if (categorySlug) {
    tags.add(`category:${categorySlug}`);
  }
  return Array.from(tags);
}

/**
 * استخراج معرّف الرابط (Slug) لمهنة الصنايعي المرتبط بالتقييم
 */
export async function resolveTechnicianCategorySlug(
  supabase: AdminSupabaseClient,
  technicianId: string
): Promise<string | null> {
  const { data: tech } = await supabase
    .from("technicians")
    .select("category_id")
    .eq("id", technicianId)
    .maybeSingle();

  const categoryId = tech?.category_id;
  if (!categoryId) return null;

  const { data: category } = await supabase
    .from("categories")
    .select("slug")
    .eq("id", categoryId)
    .maybeSingle();

  return category?.slug ?? null;
}
