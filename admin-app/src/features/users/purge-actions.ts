"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { isValidUuid } from "@/lib/utils";
import {
  NON_CLIENT_ACTION_ERROR,
  SOFT_PURGE_NAME,
  SOFT_PURGE_REASON,
  collectClientReviewRevalidationTags,
  isMissingRpcError,
  isNonClientAccount,
} from "./action-helpers";
import type { UserActionResult } from "./types";

/**
 * حذف وتطهير بيانات العميل إدارياً بأمان عبر RPC ذرية مع مسار بديل عند غياب الهجرة
 */
export async function softPurgeClientUserAction(userId: string): Promise<
  UserActionResult<{
    is_deleted: boolean;
    deleted_at: string;
    is_banned: boolean;
    banned_reason: string;
    banned_at: string;
    phone: null;
    full_name: string;
    profile_completed: boolean;
    reviews_count: number;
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
      .select("user_id, is_deleted, banned_reason, banned_at")
      .eq("user_id", cleanId)
      .maybeSingle();

    if (fetchError || !existing) {
      return { success: false, error: "ملف العميل غير موجود" };
    }
    if (existing.is_deleted) {
      return { success: false, error: "تم حذف وتطهير هذا الحساب بالفعل" };
    }

    // 1. جلب وسوم الكاش المتأثرة من تقييمات العميل المنشورة قبل حذفها
    const tags = await collectClientReviewRevalidationTags(
      access.supabase,
      cleanId
    );

    const now = new Date().toISOString();
    const preservedReason = existing.banned_reason?.trim()
      ? existing.banned_reason
      : SOFT_PURGE_REASON;
    const preservedBannedAt = existing.banned_at ?? now;

    // 2. استدعاء RPC الذرية لتطهير الملف وحذف التقييمات معاً
    const { error: rpcError } = await access.supabase.rpc(
      "admin_soft_purge_client",
      { p_user_id: cleanId }
    );

    if (rpcError) {
      if (!isMissingRpcError(rpcError)) {
        console.error(
          "Error in admin_soft_purge_client RPC:",
          rpcError.message
        );
        return {
          success: false,
          error: "تعذر حذف وتطهير الحساب، يرجى المحاولة مرة أخرى",
        };
      }

      // مسار بديل ذكي في حال عدم تطبيق هجرة 008 بعد
      const { error: purgeError } = await access.supabase
        .from("client_profiles")
        .update({
          is_deleted: true,
          deleted_at: now,
          is_banned: true,
          banned_reason: preservedReason,
          banned_at: preservedBannedAt,
          phone: null,
          full_name: SOFT_PURGE_NAME,
          profile_completed: false,
        })
        .eq("user_id", cleanId);

      if (purgeError) {
        console.error("Error soft-purging client profile:", purgeError.message);
        return {
          success: false,
          error: "تعذر تطهير بيانات العميل، يرجى المحاولة مرة أخرى",
        };
      }

      // إبطال الكاش فوراً بمجرد نجاح تحديث client_profiles لأن الـ View يخفي تقييمات المحذوف
      if (tags.length > 0) {
        await revalidateClientTags(tags);
      }
      revalidatePath("/users");
      revalidatePath("/reviews");
      revalidatePath("/");

      const { error: deleteReviewsError } = await access.supabase
        .from("technician_reviews")
        .delete()
        .eq("user_id", cleanId);

      if (deleteReviewsError) {
        console.error(
          "Error deleting purged client reviews:",
          deleteReviewsError.message
        );
        return {
          success: false,
          error: "تم تطهير الملف لكن تعذر حذف التقييمات، يرجى المحاولة مرة أخرى",
        };
      }
    } else {
      // 3. إبطال الكاش في الدليل العام وإعادة التحقق من مسارات الإدارة بعد نجاح الـ RPC
      if (tags.length > 0) {
        await revalidateClientTags(tags);
      }
      revalidatePath("/users");
      revalidatePath("/reviews");
      revalidatePath("/");
    }

    const { data: purgedProfile } = await access.supabase
      .from("client_profiles")
      .select(
        "is_deleted, deleted_at, is_banned, banned_reason, banned_at, full_name, profile_completed"
      )
      .eq("user_id", cleanId)
      .maybeSingle();

    return {
      success: true,
      data: {
        is_deleted: purgedProfile?.is_deleted ?? true,
        deleted_at: purgedProfile?.deleted_at ?? now,
        is_banned: purgedProfile?.is_banned ?? true,
        banned_reason: purgedProfile?.banned_reason || preservedReason,
        banned_at: purgedProfile?.banned_at ?? preservedBannedAt,
        phone: null,
        full_name: purgedProfile?.full_name ?? SOFT_PURGE_NAME,
        profile_completed: purgedProfile?.profile_completed ?? false,
        reviews_count: 0,
      },
    };
  } catch (err) {
    console.error("Exception in softPurgeClientUserAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حذف وتطهير الحساب",
    };
  }
}
