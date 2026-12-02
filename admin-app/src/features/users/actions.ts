"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError, parseValidUuid } from "@/lib/actions";
import { revalidateClientTags } from "@/lib/revalidate-client";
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
    const userId = parseValidUuid(input.userId);
    if (!userId) {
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
    const cleanId = parseValidUuid(userId);
    if (!cleanId) {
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

interface ConfirmPendingAuthRpcResult {
  ok?: boolean;
  error?: string;
  user_id?: string;
  email_confirmed_at?: string;
}

const CONFIRM_EMAIL_ERROR_MAP: Record<string, string> = {
  invalid_user_id: "معرف المستخدم غير صالح",
  admin_account_protected: "لا يمكن تنفيذ هذا الإجراء على حساب إداري",
  user_not_found: "لم يتم العثور على الحساب المطلوب",
  already_confirmed: "تم تأكيد البريد الإلكتروني لهذا الحساب مسبقاً",
};

/**
 * تأكيد البريد الإلكتروني يدوياً لحساب عالق قبل إكمال التسجيل
 */
export async function confirmPendingAuthEmailAction(userId: string): Promise<
  UserActionResult<{
    user_id: string;
    email_confirmed_at: string;
  }>
> {
  try {
    const cleanId = parseValidUuid(userId);
    if (!cleanId) {
      return { success: false, error: "معرف المستخدم غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error: rpcError } = await access.supabase.rpc(
      "admin_confirm_pending_auth_email",
      { p_user_id: cleanId }
    );

    if (rpcError) {
      console.error("Error confirming pending auth email:", rpcError.message);
      return {
        success: false,
        error: mapMutationError(
          rpcError,
          "تعذر تأكيد البريد الإلكتروني، يرجى المحاولة مرة أخرى"
        ),
      };
    }

    const result = (data ?? {}) as ConfirmPendingAuthRpcResult;
    if (!result.ok || !result.email_confirmed_at) {
      const errorCode = result.error ?? "";
      return {
        success: false,
        error:
          CONFIRM_EMAIL_ERROR_MAP[errorCode] ??
          "تعذر تأكيد البريد الإلكتروني لهذا الحساب",
      };
    }

    revalidatePath("/users");
    revalidatePath("/technicians");

    return {
      success: true,
      data: {
        user_id: result.user_id ?? cleanId,
        email_confirmed_at: result.email_confirmed_at,
      },
    };
  } catch (err) {
    console.error("Exception in confirmPendingAuthEmailAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تأكيد البريد الإلكتروني",
    };
  }
}
