"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import {
  mapMutationError,
  parseValidUuid,
  resolveToggleConflictError,
  sanitizeStoragePath,
} from "@/lib/actions";
import {
  buildTechnicianCacheTags,
  extractRelationSlug,
  resolveTechnicianCategorySlug,
} from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { getSignedUrl } from "@/lib/storage";
import type { TechnicianActionResult } from "./types";

const MAX_REASON_LENGTH = 500;

/**
 * قبول واعتماد بطاقة الصنايعي بدون فترة تجريبية مجانية (يبقى `subscription_ends_at` فارغاً حتى تفعيل الاشتراك المدفوع، ذرياً عبر RPC)
 */
export async function approveTechnicianAction(
  id: string
): Promise<TechnicianActionResult<{ subscription_ends_at: string | null }>> {
  try {
    const validId = parseValidUuid(id);
    if (!validId) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase.rpc("approve_technician", {
      p_technician_id: validId,
      p_trial_days: 0,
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

    const techMeta = await resolveTechnicianCategorySlug(
      access.supabase,
      validId
    );
    const tags = buildTechnicianCacheTags(
      validId,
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
    const validId = parseValidUuid(id);
    if (!validId) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const trimmedReason = typeof reason === "string" ? reason.trim() : "";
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

    const techMeta = await resolveTechnicianCategorySlug(
      access.supabase,
      validId
    );

    const { data, error } = await access.supabase
      .from("technicians")
      .update({
        verification_status: "rejected",
        rejection_reason: trimmedReason,
      })
      .eq("id", validId)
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

    if (techMeta.error || techMeta.verificationStatus !== "rejected") {
      const tags = buildTechnicianCacheTags(validId, techMeta.categorySlug, {
        includeListings: true,
        includeCategoriesTaxonomy: true,
      });
      await revalidateClientTags(tags);
    }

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

    const validId = parseValidUuid(id);
    if (!validId) {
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
      .eq("id", validId)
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
      const errorMessage = await resolveToggleConflictError(
        access.supabase
          .from("technicians")
          .select("id")
          .eq("id", validId)
          .maybeSingle(),
        {
          lookupErrorLog:
            "Error checking technician existence after toggle conflict:",
          lookupFallback: "فشل التحقق من حالة الصنايعي",
          notFound: "الصنايعي غير موجود",
          conflict: "تم تحديث حالة الصنايعي مسبقاً، يرجى تحديث الصفحة",
        }
      );
      return { success: false, error: errorMessage };
    }

    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/");

    if (data.verification_status === "approved") {
      const categorySlug = extractRelationSlug(data.categories);
      const tags = buildTechnicianCacheTags(validId, categorySlug, {
        includeListings: true,
        includeCategoriesTaxonomy: true,
      });
      await revalidateClientTags(tags);
    }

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

/**
 * تبديل شارة التوثيق اليدوي (موثق / غير موثق) لصنايعي محدد عبر RPC
 * يبطل وسوم الفني والمهنة والرئيسية فقط دون المساس بـ taxonomy:categories أو taxonomy:areas
 */
export async function toggleTechnicianVerifiedAction(
  technicianId: string,
  nextVerified: boolean
): Promise<TechnicianActionResult<{ is_verified: boolean }>> {
  try {
    const validId = parseValidUuid(technicianId);
    if (!validId) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    if (typeof nextVerified !== "boolean") {
      return { success: false, error: "قيمة حالة التوثيق غير صالحة" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase.rpc("admin_set_technician_verified", {
      p_technician_id: validId,
      p_is_verified: nextVerified,
    });

    if (error) {
      console.error("Error setting technician verified flag:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل تحديث شارة التوثيق"),
      };
    }

    revalidatePath("/technicians");
    revalidatePath("/");

    const techMeta = await resolveTechnicianCategorySlug(
      access.supabase,
      validId
    );
    if (techMeta.error || techMeta.verificationStatus === "approved") {
      const tags = buildTechnicianCacheTags(
        validId,
        techMeta.error ? null : techMeta.categorySlug,
        { includeListings: true, includeCategoriesTaxonomy: false }
      );
      await revalidateClientTags(tags);
    }

    return { success: true, data: { is_verified: nextVerified } };
  } catch (err) {
    console.error("Exception in toggleTechnicianVerifiedAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تحديث شارة التوثيق",
    };
  }
}

/**
 * تسجيل تاريخ ووقت إرسال تذكير انتهاء الاشتراك عبر واتساب
 */
export async function markExpiryRemindedAction(
  technicianId: string
): Promise<TechnicianActionResult<{ last_expiry_reminder_at: string }>> {
  try {
    const validId = parseValidUuid(technicianId);
    if (!validId) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase.rpc("admin_mark_expiry_reminded", {
      p_technician_id: validId,
    });

    if (error) {
      console.error("Error marking expiry reminder:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل تسجيل تذكير انتهاء الاشتراك"),
      };
    }

    revalidatePath("/technicians");

    return {
      success: true,
      data: { last_expiry_reminder_at: new Date().toISOString() },
    };
  } catch (err) {
    console.error("Exception in markExpiryRemindedAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تسجيل التذكير",
    };
  }
}

/**
 * تبديل استثناء صنايعي محدد من تحويل أرقام التواصل لأرقام الإدارة
 */
export async function toggleTechnicianContactOverrideAction(
  technicianId: string,
  bypassContactOverride: boolean
): Promise<TechnicianActionResult<{ bypass_contact_override: boolean }>> {
  try {
    const validId = parseValidUuid(technicianId);
    if (!validId) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    if (typeof bypassContactOverride !== "boolean") {
      return { success: false, error: "قيمة حالة استثناء التواصل غير صالحة" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase.rpc(
      "admin_set_technician_contact_override",
      {
        p_technician_id: validId,
        p_bypass_contact_override: bypassContactOverride,
      }
    );

    if (error) {
      console.error(
        "Error setting technician contact override:",
        error.message
      );
      return {
        success: false,
        error: mapMutationError(error, "فشل تحديث إعداد تحويل التواصل"),
      };
    }

    const payload = (data && typeof data === "object" ? data : {}) as {
      bypass_contact_override?: unknown;
      category_slug?: unknown;
      is_publicly_visible?: unknown;
    };

    const confirmedBypass =
      typeof payload.bypass_contact_override === "boolean"
        ? payload.bypass_contact_override
        : bypassContactOverride;
    const categorySlug =
      typeof payload.category_slug === "string" ? payload.category_slug : null;
    const isPubliclyVisible = Boolean(payload.is_publicly_visible);

    revalidatePath("/technicians");

    if (isPubliclyVisible) {
      const tags = buildTechnicianCacheTags(validId, categorySlug, {
        includeListings: true,
        includeCategoriesTaxonomy: false,
      });
      await revalidateClientTags(tags);
    }

    return {
      success: true,
      data: { bypass_contact_override: confirmedBypass },
    };
  } catch (err) {
    console.error(
      "Exception in toggleTechnicianContactOverrideAction:",
      err
    );
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تحديث إعداد تحويل التواصل",
    };
  }
}
