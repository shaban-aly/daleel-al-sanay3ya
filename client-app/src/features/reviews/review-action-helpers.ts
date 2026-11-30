import { revalidatePath, revalidateTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { CACHE_TAGS } from "@/lib/cache";
import { safeDecodeURIComponent } from "@/lib/utils";
import type { VerifiedClientGuardResult } from "@/features/client-auth/server-guard";
import { getBlockedRoleErrorMessage } from "@/features/client-auth/types";
import type { ReviewActionResult } from "./types";

export function revalidateReviewTags(
  technicianId: string,
  categorySlug?: string | null
) {
  revalidateTag(CACHE_TAGS.technician(technicianId), { expire: 0 });
  revalidatePath(`/technicians/${technicianId}`);
  if (categorySlug) {
    revalidateTag(
      CACHE_TAGS.category(safeDecodeURIComponent(categorySlug)),
      "max"
    );
  }
  revalidateTag(CACHE_TAGS.homeFeatured, "max");
  revalidatePath("/account");
}

export async function resolveCategorySlugForDelete(
  technicianId: string
): Promise<string | null> {
  try {
    const publicClient = createPublicClient();
    const { data } = await publicClient
      .from("public_technicians")
      .select("category_slug")
      .eq("id", technicianId)
      .maybeSingle();

    return (
      (data as { category_slug?: string | null } | null)?.category_slug ?? null
    );
  } catch {
    return null;
  }
}

export function mapReviewGuardFailure(
  guard: Extract<VerifiedClientGuardResult, { ok: false }>,
  mode: "upsert" | "delete"
): ReviewActionResult {
  switch (guard.status) {
    case "unauthenticated":
      return {
        error:
          mode === "upsert"
            ? "يجب تسجيل الدخول أولاً لإضافة تقييم."
            : "يجب تسجيل الدخول أولاً.",
        code: "UNAUTHENTICATED",
      };
    case "unconfirmed":
      return {
        error:
          mode === "upsert"
            ? "يجب تأكيد بريدك الإلكتروني أولاً قبل إضافة تقييم."
            : "يجب تأكيد بريدك الإلكتروني أولاً قبل حذف التقييم.",
        code: "UNAUTHENTICATED",
      };
    case "blocked_role":
      return {
        error: getBlockedRoleErrorMessage(guard.blockedRole),
        code: "RESTRICTED",
      };
    case "verification_failed":
    case "profile_sync_error":
      return { error: "تعذر التحقق من صلاحية الحساب حالياً." };
    case "banned_or_deleted":
      return {
        error:
          mode === "upsert"
            ? "حسابك مقيد ولا يمكنه إضافة أو تعديل التقييمات."
            : "حسابك مقيد ولا يمكنه حذف التقييمات.",
        code: "RESTRICTED",
      };
    case "incomplete_profile":
      return mode === "upsert"
        ? {
            error: "يرجى إكمال بيانات حسابك أولاً قبل إضافة تقييم.",
            code: "INCOMPLETE_PROFILE",
          }
        : { error: "تعذر التحقق من بيانات الحساب حالياً." };
  }
}

export function mapUpsertReviewError(
  upsertError: { code?: string; message?: string } | null
): ReviewActionResult {
  const msg = upsertError?.message || "";
  const lowerMsg = msg.toLowerCase();

  if (
    upsertError?.code === "P0001" ||
    lowerMsg.includes("hidden reviews cannot be modified")
  ) {
    if (lowerMsg.includes("moderation fields")) {
      return {
        error: "غير مصرح بتعديل حقول الإشراف الخاصة بالتقييم.",
        code: "RESTRICTED",
      };
    }
    return {
      error: "تم إخفاء هذا التقييم من قبل الإدارة ولا يمكن تعديله.",
      code: "RESTRICTED",
    };
  }

  if (
    upsertError?.code === "42501" ||
    lowerMsg.includes("row-level security")
  ) {
    return {
      error: "لا يمكنك تقييم حسابك الشخصي كصنايعي أو إضافة تقييم غير مصرح به.",
      code: "RESTRICTED",
    };
  }

  console.error("Error saving technician review:", upsertError);
  return { error: "حدث خطأ أثناء حفظ التقييم. يرجى المحاولة مرة أخرى." };
}
