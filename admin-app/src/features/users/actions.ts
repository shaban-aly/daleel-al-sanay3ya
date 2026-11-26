"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError } from "@/lib/actions";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { isValidUuid } from "@/lib/utils";
import {
  MAX_BAN_REASON_LENGTH,
  collectClientReviewRevalidationTags,
  resolveMissingOrDeletedClientError,
} from "./action-helpers";
import type { UserActionResult } from "./types";

/**
 * حظر حساب عميل مع تسجيل السبب وإبطال كاش تقييماته في الدليل العام
 */
export async function banClientUserAction(input: {
  userId: string;
  reason: string;
}): Promise<
  UserActionResult<{
    is_banned: boolean;
    banned_reason: string;
    banned_at: string;
  }>
> {
  try {
    const userId = input.userId?.trim();
    if (!userId) {
      return { success: false, error: "معرف العميل مطلوب" };
    }
    if (!isValidUuid(userId)) {
      return { success: false, error: "معرف العميل غير صالح" };
    }

    const trimmedReason =
      typeof input.reason === "string" ? input.reason.trim() : "";
    if (!trimmedReason) {
      return { success: false, error: "يرجى كتابة سبب حظر العميل" };
    }
    if (trimmedReason.length > MAX_BAN_REASON_LENGTH) {
      return {
        success: false,
        error: `يجب ألا يتجاوز سبب الحظر ${MAX_BAN_REASON_LENGTH} حرف`,
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const bannedAt = new Date().toISOString();
    const { data: updated, error: updateError } = await access.supabase
      .from("client_profiles")
      .update({
        is_banned: true,
        banned_reason: trimmedReason,
        banned_at: bannedAt,
      })
      .eq("user_id", userId)
      .eq("is_deleted", false)
      .eq("is_banned", false)
      .select("user_id")
      .maybeSingle();

    if (updateError) {
      console.error("Error banning client user:", updateError.message);
      return {
        success: false,
        error: mapMutationError(
          updateError,
          "تعذر حظر العميل، يرجى المحاولة مرة أخرى"
        ),
      };
    }

    if (!updated) {
      const missingOrDeletedError = await resolveMissingOrDeletedClientError(
        access.supabase,
        userId,
        false
      );
      return { success: false, error: missingOrDeletedError };
    }

    const tags = await collectClientReviewRevalidationTags(
      access.supabase,
      userId
    );
    if (tags.length > 0) {
      await revalidateClientTags(tags);
    }

    revalidatePath("/users");
    revalidatePath("/reviews");
    revalidatePath("/");

    return {
      success: true,
      data: {
        is_banned: true,
        banned_reason: trimmedReason,
        banned_at: bannedAt,
      },
    };
  } catch (err) {
    console.error("Exception in banClientUserAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حظر العميل",
    };
  }
}

/**
 * فك حظر حساب عميل وإبطال كاش تقييماته في الدليل العام
 */
export async function unbanClientUserAction(userId: string): Promise<
  UserActionResult<{
    is_banned: boolean;
    banned_reason: null;
    banned_at: null;
  }>
> {
  try {
    const cleanId = userId?.trim();
    if (!cleanId) {
      return { success: false, error: "معرف العميل مطلوب" };
    }
    if (!isValidUuid(cleanId)) {
      return { success: false, error: "معرف العميل غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: updated, error: updateError } = await access.supabase
      .from("client_profiles")
      .update({
        is_banned: false,
        banned_reason: null,
        banned_at: null,
      })
      .eq("user_id", cleanId)
      .eq("is_deleted", false)
      .eq("is_banned", true)
      .select("user_id")
      .maybeSingle();

    if (updateError) {
      console.error("Error unbanning client user:", updateError.message);
      return {
        success: false,
        error: mapMutationError(
          updateError,
          "تعذر فك حظر العميل، يرجى المحاولة مرة أخرى"
        ),
      };
    }

    if (!updated) {
      const missingOrDeletedError = await resolveMissingOrDeletedClientError(
        access.supabase,
        cleanId,
        true
      );
      return { success: false, error: missingOrDeletedError };
    }

    const tags = await collectClientReviewRevalidationTags(
      access.supabase,
      cleanId
    );
    if (tags.length > 0) {
      await revalidateClientTags(tags);
    }

    revalidatePath("/users");
    revalidatePath("/reviews");
    revalidatePath("/");

    return {
      success: true,
      data: {
        is_banned: false,
        banned_reason: null,
        banned_at: null,
      },
    };
  } catch (err) {
    console.error("Exception in unbanClientUserAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء فك الحظر",
    };
  }
}
