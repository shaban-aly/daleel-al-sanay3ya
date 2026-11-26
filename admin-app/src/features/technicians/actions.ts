"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError, sanitizeStoragePath } from "@/lib/actions";
import {
  buildTechnicianCacheTags,
  extractRelationSlug,
  resolveTechnicianCategorySlug,
} from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { getSignedUrl } from "@/lib/storage";
import { isValidUuid } from "@/lib/utils";
import type { TechnicianActionResult } from "./types";

const MAX_REASON_LENGTH = 500;

/**
 * قبول واعتماد بطاقة الصنايعي مع منح 30 يوماً فترة تجريبية مجانية لأول مرة (ذرياً عبر RPC)
 */
export async function approveTechnicianAction(
  id: string
): Promise<TechnicianActionResult<{ subscription_ends_at: string | null }>> {
  try {
    if (!id || !isValidUuid(id)) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase.rpc("approve_technician", {
      p_technician_id: id,
      p_trial_days: 30,
    });

    if (error) {
      console.error("Error approving technician:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل اعتماد الصنايعي"),
      };
    }

    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/");

    const techMeta = await resolveTechnicianCategorySlug(access.supabase, id);
    const tags = buildTechnicianCacheTags(
      id,
      techMeta.error ? null : techMeta.categorySlug,
      { includeListings: true, includeCategoriesTaxonomy: true }
    );
    await revalidateClientTags(tags);

    return {
      success: true,
      data: { subscription_ends_at: (data as string) || null },
    };
  } catch (err) {
    console.error("Exception in approveTechnicianAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء اعتماد الصنايعي",
    };
  }
}

/**
 * رفض بطاقة الصنايعي مع تسجيل سبب الرفض الإلزامي
 */
export async function rejectTechnicianAction(
  id: string,
  reason: string
): Promise<TechnicianActionResult<void>> {
  try {
    if (!id || !isValidUuid(id)) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const trimmedReason = reason?.trim();
    if (!trimmedReason) {
      return {
        success: false,
        error: "يجب كتابة سبب الرفض لتوضيحه للصنايعي في لوحة تحكمه",
      };
    }

    if (trimmedReason.length > MAX_REASON_LENGTH) {
      return {
        success: false,
        error: `سبب الرفض يجب ألا يتجاوز ${MAX_REASON_LENGTH} حرف`,
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const techMeta = await resolveTechnicianCategorySlug(access.supabase, id);

    const { data, error } = await access.supabase
      .from("technicians")
      .update({
        verification_status: "rejected",
        rejection_reason: trimmedReason,
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Error rejecting technician:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل رفض طلب الصنايعي"),
      };
    }

    if (!data) {
      return { success: false, error: "الصنايعي غير موجود" };
    }

    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/");

    const includeGlobalLists =
      Boolean(techMeta.error) || techMeta.verificationStatus === "approved";
    const tags = buildTechnicianCacheTags(
      id,
      includeGlobalLists ? techMeta.categorySlug : null,
      {
        includeListings: includeGlobalLists,
        includeCategoriesTaxonomy: includeGlobalLists,
      }
    );
    await revalidateClientTags(tags);

    return { success: true };
  } catch (err) {
    console.error("Exception in rejectTechnicianAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء رفض طلب الصنايعي",
    };
  }
}

/**
 * تبديل حالة تفعيل حساب الصنايعي (تعطيل أو تنشيط)
 */
export async function toggleTechnicianActiveAction(
  id: string,
  currentStatus: boolean
): Promise<TechnicianActionResult<{ is_active: boolean }>> {
  try {
    if (typeof currentStatus !== "boolean") {
      return { success: false, error: "الحالة الحالية غير صالحة" };
    }

    if (!id || !isValidUuid(id)) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const nextStatus = !currentStatus;
    const { data, error } = await access.supabase
      .from("technicians")
      .update({ is_active: nextStatus })
      .eq("id", id)
      .eq("is_active", currentStatus)
      .select("id, verification_status, categories(slug)")
      .maybeSingle();

    if (error) {
      console.error("Error toggling technician status:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل تغيير حالة تفعيل الصنايعي"),
      };
    }

    if (!data) {
      const { data: existing, error: lookupError } = await access.supabase
        .from("technicians")
        .select("id, is_active")
        .eq("id", id)
        .maybeSingle();

      if (lookupError) {
        console.error(
          "Error checking technician existence after toggle conflict:",
          lookupError.message
        );
        return {
          success: false,
          error: mapMutationError(lookupError, "فشل التحقق من حالة الصنايعي"),
        };
      }

      if (!existing) {
        return { success: false, error: "الصنايعي غير موجود" };
      }

      return {
        success: false,
        error: "تم تحديث حالة الصنايعي مسبقاً، يرجى تحديث الصفحة",
      };
    }

    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/");

    const isApproved = data.verification_status === "approved";
    const categorySlug = isApproved
      ? extractRelationSlug(data.categories)
      : null;
    const tags = buildTechnicianCacheTags(id, categorySlug, {
      includeListings: isApproved,
      includeCategoriesTaxonomy: isApproved,
    });
    await revalidateClientTags(tags);

    return { success: true, data: { is_active: nextStatus } };
  } catch (err) {
    console.error("Exception in toggleTechnicianActiveAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تغيير حالة الصنايعي",
    };
  }
}

/**
 * توليد رابط موقع وآمن لمعاينة صورة بطاقة الرقم القومي من المتصفح
 */
export async function getSignedIdCardUrlAction(
  idCardPath: string | null
): Promise<TechnicianActionResult<string>> {
  try {
    const safePath = sanitizeStoragePath(idCardPath);
    if (!safePath) {
      return { success: false, error: "مسار صورة البطاقة غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const url = await getSignedUrl("id-cards", safePath, 300, access.supabase);
    if (!url) {
      return {
        success: false,
        error: "تعذر توليد رابط معاينة البطاقة أو أن الملف غير موجود",
      };
    }

    return { success: true, data: url };
  } catch (err) {
    console.error("Exception in getSignedIdCardUrlAction:", err);
    return {
      success: false,
      error: "حدث خطأ أثناء إعداد رابط معاينة البطاقة",
    };
  }
}
