"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { getSignedUrl } from "@/lib/storage";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { getCategorySlug } from "./action-helpers";
import type { TechnicianActionResult } from "./types";

/**
 * قبول واعتماد بطاقة الصنايعي مع منح 30 يوماً فترة تجريبية مجانية لأول مرة (ذرياً عبر RPC)
 */
export async function approveTechnicianAction(
  id: string
): Promise<TechnicianActionResult<{ subscription_ends_at: string | null }>> {
  try {
    if (!id) {
      return { success: false, error: "معرف الصنايعي مطلوب" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: tech } = await access.supabase
      .from("technicians")
      .select("category_id, categories(slug)")
      .eq("id", id)
      .maybeSingle();

    const { data, error } = await access.supabase.rpc("approve_technician", {
      p_technician_id: id,
      p_trial_days: 30,
    });

    if (error) {
      console.error("Error approving technician:", error.message);
      return {
        success: false,
        error: `فشل اعتماد الصنايعي: ${error.message}`,
      };
    }

    revalidatePath("/technicians");
    const categorySlug = getCategorySlug(tech);
    const tags = ["technician:" + id, "home:featured", "taxonomy:categories"];
    if (categorySlug) {
      tags.push(`category:${categorySlug}`);
    }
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
    if (!id) {
      return { success: false, error: "معرف الصنايعي مطلوب" };
    }

    const trimmedReason = reason?.trim();
    if (!trimmedReason) {
      return {
        success: false,
        error: "يجب كتابة سبب الرفض لتوضيحه للصنايعي في لوحة تحكمه",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: tech } = await access.supabase
      .from("technicians")
      .select("verification_status, category_id, categories(slug)")
      .eq("id", id)
      .maybeSingle();

    const { error } = await access.supabase
      .from("technicians")
      .update({
        verification_status: "rejected",
        rejection_reason: trimmedReason,
      })
      .eq("id", id);

    if (error) {
      console.error("Error rejecting technician:", error.message);
      return {
        success: false,
        error: `فشل رفض طلب الصنايعي: ${error.message}`,
      };
    }

    revalidatePath("/technicians");
    const tags = [`technician:${id}`];
    if (tech?.verification_status === "approved") {
      tags.push("home:featured", "taxonomy:categories");
      const categorySlug = getCategorySlug(tech);
      if (categorySlug) {
        tags.push(`category:${categorySlug}`);
      }
    }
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
    if (!id) {
      return { success: false, error: "معرف الصنايعي مطلوب" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const nextStatus = !currentStatus;
    const { error } = await access.supabase
      .from("technicians")
      .update({ is_active: nextStatus })
      .eq("id", id);

    if (error) {
      console.error("Error toggling technician status:", error.message);
      return {
        success: false,
        error: `فشل تغيير حالة تفعيل الصنايعي: ${error.message}`,
      };
    }

    revalidatePath("/technicians");
    const { data: tech } = await access.supabase
      .from("technicians")
      .select("category_id, categories(slug)")
      .eq("id", id)
      .maybeSingle();
    const categorySlug = getCategorySlug(tech);
    const tags = ["technician:" + id, "home:featured", "taxonomy:categories"];
    if (categorySlug) {
      tags.push(`category:${categorySlug}`);
    }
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
    if (!idCardPath) {
      return { success: false, error: "مسار صورة البطاقة غير متوفر" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const url = await getSignedUrl("id-cards", idCardPath, 300, access.supabase);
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
