import type { AdminSupabaseClient } from "@/features/auth/queries";
import { chunkArray } from "@/lib/utils";

export const MAX_BAN_REASON_LENGTH = 500;
export const IN_BATCH_SIZE = 100;
export const SOFT_PURGE_REASON = "تم حذف الحساب وتطهير بياناته إدارياً";
export const SOFT_PURGE_NAME = "مستخدم محذوف";

export const NON_CLIENT_ACTION_ERROR =
  "لا يمكن تطبيق إجراءات العملاء على حساب إداري أو حساب صنايعي";

export function isMissingRpcError(error: {
  code?: string;
  message?: string;
}): boolean {
  if (error.code === "PGRST202" || error.code === "42883") return true;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("could not find the function") ||
    (msg.includes("function") && msg.includes("does not exist"))
  );
}

export async function isNonClientAccount(
  supabase: AdminSupabaseClient,
  userId: string
): Promise<boolean> {
  const [adminRes, techRes] = await Promise.all([
    supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("technicians")
      .select("id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle(),
  ]);

  if (adminRes.error) {
    console.error("Error checking admin_users:", adminRes.error.message);
    throw new Error(adminRes.error.message);
  }
  if (techRes.error) {
    console.error("Error checking technicians:", techRes.error.message);
    throw new Error(techRes.error.message);
  }

  return Boolean(adminRes.data || techRes.data);
}

export async function collectClientReviewRevalidationTags(
  supabase: AdminSupabaseClient,
  userId: string
): Promise<string[]> {
  const { data: reviews } = await supabase
    .from("technician_reviews")
    .select("technician_id")
    .eq("user_id", userId)
    .eq("status", "published")
    .limit(1000);

  const techIds = Array.from(
    new Set((reviews ?? []).map((r) => r.technician_id).filter(Boolean))
  );

  if (techIds.length === 0) {
    return [];
  }

  const techBatches = await Promise.all(
    chunkArray(techIds, IN_BATCH_SIZE).map((batch) =>
      supabase
        .from("technicians")
        .select("id, category_id")
        .in("id", batch)
        .limit(IN_BATCH_SIZE)
    )
  );

  const categoryIds = Array.from(
    new Set(
      techBatches
        .flatMap((res) => res.data ?? [])
        .map((t) => t.category_id)
        .filter(Boolean)
    )
  );

  const categorySlugs = new Set<string>();
  if (categoryIds.length > 0) {
    const catBatches = await Promise.all(
      chunkArray(categoryIds, IN_BATCH_SIZE).map((batch) =>
        supabase
          .from("categories")
          .select("slug")
          .in("id", batch)
          .limit(IN_BATCH_SIZE)
      )
    );

    for (const res of catBatches) {
      for (const cat of res.data ?? []) {
        if (cat.slug) categorySlugs.add(cat.slug);
      }
    }
  }

  const tags = new Set<string>(["home:featured"]);
  for (const techId of techIds) {
    tags.add(`technician:${techId}`);
  }
  for (const slug of categorySlugs) {
    tags.add(`category:${slug}`);
  }

  return Array.from(tags);
}
