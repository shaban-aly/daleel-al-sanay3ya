"use server";

import { createPublicClient } from "@/lib/supabase/public";
import { isValidUuid } from "@/lib/utils";
import { requireVerifiedClient } from "@/features/client-auth/server-guard";
import {
  mapReviewGuardFailure,
  mapUpsertReviewError,
  resolveCategorySlugForDelete,
  revalidateReviewTags,
} from "./review-action-helpers";
import type { OwnReview, ReviewActionResult } from "./types";

export async function upsertReviewAction(input: {
  technicianId: string;
  rating: number;
  comment?: string | null;
}): Promise<ReviewActionResult> {
  const { technicianId, rating, comment } = input;

  if (!isValidUuid(technicianId)) {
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
    return mapReviewGuardFailure(guard, "upsert");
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
    return mapUpsertReviewError(upsertError);
  }

  const serverCategorySlug =
    (techRes.data as { id: string; category_slug?: string | null })
      .category_slug ?? null;
  revalidateReviewTags(technicianId, serverCategorySlug);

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
}): Promise<ReviewActionResult> {
  const { reviewId, technicianId } = input;

  if (!isValidUuid(reviewId)) {
    return { error: "معرّف التقييم غير صالح.", code: "VALIDATION" };
  }

  if (!isValidUuid(technicianId)) {
    return { error: "معرّف الصنايعي غير صالح.", code: "VALIDATION" };
  }

  const guard = await requireVerifiedClient({
    syncIfMissing: false,
    requireCompletedProfile: false,
  });

  if (!guard.ok) {
    return mapReviewGuardFailure(guard, "delete");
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

  const resolvedSlug = await resolveCategorySlugForDelete(technicianId);
  revalidateReviewTags(technicianId, resolvedSlug);

  return { success: "تم حذف التقييم بنجاح." };
}
