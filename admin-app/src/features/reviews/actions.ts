"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError } from "@/lib/actions";
import {
  buildTechnicianCacheTags,
  extractRelationSlug,
} from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { isValidUuid } from "@/lib/utils";
import {
  MAX_REASON_LENGTH,
  VALID_REVIEW_STATUSES,
} from "./action-helpers";
import type { ReviewActionResult, ReviewStatus } from "./types";

/**
 * تبديل حالة ظهور التقييم (نشر / إخفاء) مع سبب اختياري وملاحظة إدارية
 */
export async function toggleReviewVisibilityAction(input: {
  reviewId: string;
  nextStatus: ReviewStatus;
  hiddenReason?: string | null;
  adminNote?: string | null;
}): Promise<
  ReviewActionResult<{
    status: ReviewStatus;
    hidden_reason: string | null;
    admin_note: string | null;
    updated_at: string;
  }>
> {
  try {
    const reviewId = input.reviewId?.trim();
    if (!reviewId) {
      return { success: false, error: "معرف التقييم مطلوب" };
    }
    if (!isValidUuid(reviewId)) {
      return { success: false, error: "معرف التقييم غير صالح" };
    }

    if (!VALID_REVIEW_STATUSES.includes(input.nextStatus)) {
      return { success: false, error: "حالة التقييم غير صالحة" };
    }

    const trimmedReason =
      typeof input.hiddenReason === "string" ? input.hiddenReason.trim() : "";
    if (trimmedReason.length > MAX_REASON_LENGTH) {
      return {
        success: false,
        error: `يجب ألا يتجاوز سبب الإخفاء ${MAX_REASON_LENGTH} حرف`,
      };
    }

    const trimmedNote =
      typeof input.adminNote === "string" ? input.adminNote.trim() : "";
    if (trimmedNote.length > MAX_REASON_LENGTH) {
      return {
        success: false,
        error: `يجب ألا تتجاوز ملاحظة الإدارة ${MAX_REASON_LENGTH} حرف`,
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const normalizedHiddenReason =
      input.nextStatus === "hidden" && trimmedReason.length > 0
        ? trimmedReason
        : null;

    const updatePayload: {
      status: ReviewStatus;
      hidden_reason: string | null;
      admin_note?: string | null;
    } = {
      status: input.nextStatus,
      hidden_reason: normalizedHiddenReason,
    };

    if (input.adminNote !== undefined) {
      updatePayload.admin_note = trimmedNote.length > 0 ? trimmedNote : null;
    }

    const { data, error } = await access.supabase
      .from("technician_reviews")
      .update(updatePayload)
      .eq("id", reviewId)
      .select(
        "id, technician_id, status, hidden_reason, admin_note, updated_at, technicians(categories(slug))"
      )
      .maybeSingle();

    if (error) {
      console.error("Error toggling review visibility:", error.message);
      return {
        success: false,
        error: mapMutationError(
          error,
          "تعذر تحديث حالة التقييم، يرجى المحاولة مرة أخرى"
        ),
      };
    }

    if (!data) {
      return { success: false, error: "التقييم غير موجود أو تم حذفه" };
    }

    const categorySlug = extractRelationSlug(data.technicians);
    await revalidateClientTags(
      buildTechnicianCacheTags(data.technician_id, categorySlug, {
        includeListings: true,
        includeCategoriesTaxonomy: false,
      })
    );

    revalidatePath("/reviews");
    revalidatePath("/");

    return {
      success: true,
      data: {
        status: data.status as ReviewStatus,
        hidden_reason: data.hidden_reason,
        admin_note: data.admin_note,
        updated_at: data.updated_at,
      },
    };
  } catch (err) {
    console.error("Exception in toggleReviewVisibilityAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تحديث حالة التقييم",
    };
  }
}

/**
 * تحديث الملاحظة الإدارية الداخلية على التقييم
 */
export async function updateReviewNoteAction(input: {
  reviewId: string;
  adminNote: string | null;
}): Promise<
  ReviewActionResult<{
    admin_note: string | null;
    updated_at: string;
  }>
> {
  try {
    const reviewId = input.reviewId?.trim();
    if (!reviewId) {
      return { success: false, error: "معرف التقييم مطلوب" };
    }
    if (!isValidUuid(reviewId)) {
      return { success: false, error: "معرف التقييم غير صالح" };
    }

    const trimmedNote =
      typeof input.adminNote === "string" ? input.adminNote.trim() : "";
    if (trimmedNote.length > MAX_REASON_LENGTH) {
      return {
        success: false,
        error: `يجب ألا تتجاوز ملاحظة الإدارة ${MAX_REASON_LENGTH} حرف`,
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const normalizedNote = trimmedNote.length > 0 ? trimmedNote : null;

    const { data, error } = await access.supabase
      .from("technician_reviews")
      .update({ admin_note: normalizedNote })
      .eq("id", reviewId)
      .select("id, admin_note, updated_at")
      .maybeSingle();

    if (error) {
      console.error("Error updating review admin note:", error.message);
      return {
        success: false,
        error: mapMutationError(
          error,
          "تعذر حفظ الملاحظة، يرجى المحاولة مرة أخرى"
        ),
      };
    }

    if (!data) {
      return { success: false, error: "التقييم غير موجود أو تم حذفه" };
    }

    revalidatePath("/reviews");

    return {
      success: true,
      data: {
        admin_note: data.admin_note,
        updated_at: data.updated_at,
      },
    };
  } catch (err) {
    console.error("Exception in updateReviewNoteAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حفظ الملاحظة",
    };
  }
}

/**
 * حذف التقييم نهائياً مع إبطال وسوم الكاش المرتبطة بالصنايعي وتصنيفه
 */
export async function deleteReviewAdminAction(
  reviewId: string
): Promise<ReviewActionResult<void>> {
  try {
    const cleanId = reviewId?.trim();
    if (!cleanId) {
      return { success: false, error: "معرف التقييم مطلوب" };
    }
    if (!isValidUuid(cleanId)) {
      return { success: false, error: "معرف التقييم غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: deletedReview, error: deleteError } = await access.supabase
      .from("technician_reviews")
      .delete()
      .eq("id", cleanId)
      .select("id, technician_id, status, technicians(categories(slug))")
      .maybeSingle();

    if (deleteError) {
      console.error("Error deleting review:", deleteError.message);
      return {
        success: false,
        error: mapMutationError(
          deleteError,
          "تعذر حذف التقييم، يرجى المحاولة مرة أخرى"
        ),
      };
    }

    if (!deletedReview) {
      return { success: false, error: "التقييم غير موجود أو تم حذفه بالفعل" };
    }

    if (deletedReview.status === "published") {
      const categorySlug = extractRelationSlug(deletedReview.technicians);
      await revalidateClientTags(
        buildTechnicianCacheTags(deletedReview.technician_id, categorySlug, {
          includeListings: true,
          includeCategoriesTaxonomy: false,
        })
      );
    }

    revalidatePath("/reviews");
    revalidatePath("/");

    return { success: true };
  } catch (err) {
    console.error("Exception in deleteReviewAdminAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حذف التقييم",
    };
  }
}
