"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "@/lib/supabase/public";
import { CACHE_TAGS } from "@/lib/cache";
import { requireVerifiedClient } from "@/features/client-auth/server-guard";
import { getBlockedRoleErrorMessage } from "@/features/client-auth/types";
import type { OwnReview, ReviewActionResult } from "./types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function revalidateReviewTags(
  technicianId: string,
  categorySlug?: string | null
) {
  revalidateTag(CACHE_TAGS.technician(technicianId), { expire: 0 });
  revalidatePath(`/technicians/${technicianId}`);
  if (categorySlug) {
    let decoded = categorySlug;
    try {
      decoded = decodeURIComponent(categorySlug);
    } catch {
      // الاحتفاظ بالنص الأصلي
    }
    revalidateTag(CACHE_TAGS.category(decoded), "max");
  }
  revalidateTag(CACHE_TAGS.homeFeatured, "max");
}

async function resolveCategorySlugForDelete(
  supabase: SupabaseClient,
  technicianId: string
): Promise<string | null> {
  try {
    const publicClient = createPublicClient();
    const { data: pubTech } = await publicClient
      .from("public_technicians")
      .select("category_slug")
      .eq("id", technicianId)
      .maybeSingle();

    const pubSlug = (pubTech as { category_slug?: string | null } | null)
      ?.category_slug;
    if (pubSlug) return pubSlug;

    const { data: tech } = await supabase
      .from("technicians")
      .select("category_id")
      .eq("id", technicianId)
      .maybeSingle();

    if (!tech?.category_id) return null;

    const { data: cat } = await publicClient
      .from("categories")
      .select("slug")
      .eq("id", tech.category_id)
      .maybeSingle();

    return cat?.slug || null;
  } catch {
    return null;
  }
}

export async function upsertReviewAction(input: {
  technicianId: string;
  categorySlug?: string | null;
  rating: number;
  comment?: string | null;
}): Promise<ReviewActionResult> {
  const { technicianId, rating, comment } = input;

  if (!technicianId || !UUID_REGEX.test(technicianId)) {
    return { error: "معرّف الصنايعي غير صالح.", code: "VALIDATION" };
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return { error: "يرجى اختيار تقييم من 1 إلى 5 نجوم.", code: "VALIDATION" };
  }

  const trimmedComment = (comment || "").trim();
  if (trimmedComment.length > 500) {
    return {
      error: "التعليق يجب ألا يتجاوز 500 حرف.",
      code: "VALIDATION",
    };
  }
  const cleanComment = trimmedComment.length > 0 ? trimmedComment : null;

  const guard = await requireVerifiedClient({
    syncIfMissing: true,
    requireCompletedProfile: true,
  });

  if (!guard.ok) {
    switch (guard.status) {
      case "unauthenticated":
        return {
          error: "يجب تسجيل الدخول أولاً لإضافة تقييم.",
          code: "UNAUTHENTICATED",
        };
      case "unconfirmed":
        return {
          error: "يجب تأكيد بريدك الإلكتروني أولاً قبل إضافة تقييم.",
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
          error: "حسابك مقيد ولا يمكنه إضافة أو تعديل التقييمات.",
          code: "RESTRICTED",
        };
      case "incomplete_profile":
        return {
          error: "يرجى إكمال بيانات حسابك أولاً قبل إضافة تقييم.",
          code: "INCOMPLETE_PROFILE",
        };
    }
  }

  const { supabase, user } = guard;
  const publicClient = createPublicClient();

  const [techRes, ownTechRes, existingReviewRes] = await Promise.all([
    publicClient
      .from("public_technicians")
      .select("id, category_slug")
      .eq("id", technicianId)
      .maybeSingle(),
    supabase.rpc("is_own_technician", {
      p_technician_id: technicianId,
    }),
    supabase
      .from("technician_reviews")
      .select("id, status")
      .eq("technician_id", technicianId)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (!ownTechRes.error && ownTechRes.data === true) {
    return {
      error: "لا يمكنك تقييم حسابك الشخصي كصنايعي.",
      code: "RESTRICTED",
    };
  }

  if (!techRes.data) {
    return { error: "هذا الصنايعي غير متاح في الدليل حالياً." };
  }

  const existingReview = existingReviewRes.data;
  if (existingReview?.status === "hidden") {
    return {
      error: "تم إخفاء تقييمك السابق من قِبل الإدارة ولا يمكن تعديله.",
      code: "RESTRICTED",
    };
  }

  const { data: saved, error: upsertError } = await supabase
    .from("technician_reviews")
    .upsert(
      {
        technician_id: technicianId,
        user_id: user.id,
        rating: numericRating,
        comment: cleanComment,
      },
      { onConflict: "technician_id,user_id" }
    )
    .select(
      "id, technician_id, rating, comment, status, hidden_reason, created_at, updated_at"
    )
    .single();

  if (upsertError || !saved) {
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

  const serverCategorySlug =
    (techRes.data as { id: string; category_slug?: string | null })
      .category_slug ?? null;
  revalidateReviewTags(technicianId, serverCategorySlug);
  revalidatePath("/account");

  return {
    success: existingReview
      ? "تم تحديث تقييمك بنجاح."
      : "تم نشر تقييمك بنجاح، شكراً لمشاركتك!",
    review: saved as OwnReview,
  };
}

export async function deleteMyReviewAction(input: {
  reviewId: string;
  technicianId: string;
  categorySlug?: string | null;
}): Promise<ReviewActionResult> {
  const { reviewId, technicianId } = input;

  if (!reviewId || !UUID_REGEX.test(reviewId)) {
    return { error: "معرّف التقييم غير صالح.", code: "VALIDATION" };
  }

  if (!technicianId || !UUID_REGEX.test(technicianId)) {
    return { error: "معرّف الصنايعي غير صالح.", code: "VALIDATION" };
  }

  const guard = await requireVerifiedClient({
    syncIfMissing: false,
    requireCompletedProfile: false,
  });

  if (!guard.ok) {
    switch (guard.status) {
      case "unauthenticated":
        return { error: "يجب تسجيل الدخول أولاً.", code: "UNAUTHENTICATED" };
      case "unconfirmed":
        return {
          error: "يجب تأكيد بريدك الإلكتروني أولاً قبل حذف التقييم.",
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
          error: "حسابك مقيد ولا يمكنه حذف التقييمات.",
          code: "RESTRICTED",
        };
      case "incomplete_profile":
        return { error: "تعذر التحقق من بيانات الحساب حالياً." };
    }
  }

  const { supabase, user } = guard;

  const { data: deleted, error } = await supabase
    .from("technician_reviews")
    .delete()
    .eq("id", reviewId)
    .eq("user_id", user.id)
    .eq("technician_id", technicianId)
    .eq("status", "published")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Error deleting review:", error);
    return { error: "تعذر حذف التقييم. يرجى المحاولة مرة أخرى." };
  }

  if (!deleted) {
    return {
      error: "تعذر حذف التقييم أو أن التقييم مخفي إدارياً.",
    };
  }

  const resolvedSlug = await resolveCategorySlugForDelete(supabase, technicianId);
  revalidateReviewTags(technicianId, resolvedSlug);
  revalidatePath("/account");

  return { success: "تم حذف التقييم بنجاح." };
}
