"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { isValidUuid } from "@/lib/utils";
import {
  MAX_BAN_REASON_LENGTH,
  NON_CLIENT_ACTION_ERROR,
  collectClientReviewRevalidationTags,
  isNonClientAccount,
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

    if (await isNonClientAccount(access.supabase, userId)) {
      return { success: false, error: NON_CLIENT_ACTION_ERROR };
    }

    const { data: existing, error: fetchError } = await access.supabase
      .from("client_profiles")
      .select("user_id, is_deleted")
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchError || !existing) {
      return { success: false, error: "ملف العميل غير موجود" };
    }
    if (existing.is_deleted) {
      return { success: false, error: "لا يمكن تعديل حساب تم حذفه وتطهيره بالفعل" };
    }

    const bannedAt = new Date().toISOString();
    const { error: updateError } = await access.supabase
      .from("client_profiles")
      .update({
        is_banned: true,
        banned_reason: trimmedReason,
        banned_at: bannedAt,
      })
      .eq("user_id", userId);

    if (updateError) {
      console.error("Error banning client user:", updateError.message);
      return {
        success: false,
        error: "تعذر حظر العميل، يرجى المحاولة مرة أخرى",
      };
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

    if (await isNonClientAccount(access.supabase, cleanId)) {
      return { success: false, error: NON_CLIENT_ACTION_ERROR };
    }

    const { data: existing, error: fetchError } = await access.supabase
      .from("client_profiles")
      .select("user_id, is_deleted")
      .eq("user_id", cleanId)
      .maybeSingle();

    if (fetchError || !existing) {
      return { success: false, error: "ملف العميل غير موجود" };
    }
    if (existing.is_deleted) {
      return { success: false, error: "لا يمكن فك حظر حساب تم حذفه وتطهيره" };
    }

    const { error: updateError } = await access.supabase
      .from("client_profiles")
      .update({
        is_banned: false,
        banned_reason: null,
        banned_at: null,
      })
      .eq("user_id", cleanId);

    if (updateError) {
      console.error("Error unbanning client user:", updateError.message);
      return {
        success: false,
        error: "تعذر فك حظر العميل، يرجى المحاولة مرة أخرى",
      };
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
