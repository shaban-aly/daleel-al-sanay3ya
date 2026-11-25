"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { sanitizePhoneNumber, sanitizeWhatsappNumber } from "@/lib/utils";
import { getCategorySlug } from "./action-helpers";
import type {
  CreateAdminTechnicianInput,
  TechnicianActionResult,
} from "./types";

/**
 * تمديد اشتراك الصنايعي يدوياً مع فحص استباقي لمنع التمديد المزدوج
 * إذا كان هناك طلب إيصال معلق، يُلزم الأدمن باعتماده من قسم الاشتراكات
 */
export async function manualExtendSubscriptionAction(
  technicianId: string,
  days: number = 30
): Promise<TechnicianActionResult<{ subscription_ends_at: string }>> {
  try {
    if (!technicianId) {
      return { success: false, error: "معرف الصنايعي مطلوب" };
    }

    if (days <= 0 || days > 365) {
      return {
        success: false,
        error: "عدد أيام التمديد يجب أن يكون بين 1 و 365 يوماً",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    // 1) فحص استباقي: هل يوجد طلب إيصال معلق لهذا الصنايعي؟
    const { data: pendingRequests, error: checkError } = await access.supabase
      .from("subscription_requests")
      .select("id")
      .eq("technician_id", technicianId)
      .eq("status", "pending")
      .limit(1);

    if (checkError) {
      console.error(
        "Error checking pending subscription requests:",
        checkError.message
      );
      return {
        success: false,
        error: "فشل التحقق من طلبات التجديد المعلقة للصنايعي",
      };
    }

    if (pendingRequests && pendingRequests.length > 0) {
      return {
        success: false,
        error:
          "يوجد طلب إيصال معلق لهذا الصنايعي. يرجى مراجعة واعتماد الإيصال من قسم الاشتراكات بدلاً من التمديد اليدوي.",
      };
    }

    // 2) تنفيذ RPC التمديد
    const { data: newEnd, error: rpcError } = await access.supabase.rpc(
      "extend_technician_subscription",
      {
        p_technician_id: technicianId,
        p_days: days,
      }
    );

    if (rpcError) {
      console.error(
        "Error extending technician subscription:",
        rpcError.message
      );
      return {
        success: false,
        error: `فشل تمديد الاشتراك: ${rpcError.message}`,
      };
    }

    revalidatePath("/technicians");
    const { data: tech } = await access.supabase
      .from("technicians")
      .select("category_id, categories(slug)")
      .eq("id", technicianId)
      .maybeSingle();
    const categorySlug = getCategorySlug(tech);
    const tags = [
      "technician:" + technicianId,
      "home:featured",
      "taxonomy:categories",
    ];
    if (categorySlug) {
      tags.push(`category:${categorySlug}`);
    }
    await revalidateClientTags(tags);

    return {
      success: true,
      data: { subscription_ends_at: newEnd as string },
    };
  } catch (err) {
    console.error("Exception in manualExtendSubscriptionAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تمديد الاشتراك",
    };
  }
}

/**
 * إضافة صنايعي جديد مباشرة من لوحة الأدمن بدون الحاجة لحساب Auth
 * مع تفعيل الحساب فورياً واعتماده ومنحه فترة اشتراك أولية
 */
export async function createTechnicianByAdminAction(
  formData: CreateAdminTechnicianInput
): Promise<TechnicianActionResult<{ id: string }>> {
  try {
    const fullName = formData.fullName?.trim();
    if (!fullName || fullName.length < 2) {
      return { success: false, error: "الاسم الكامل مطلوب (حرفان على الأقل)" };
    }

    if (!formData.categoryId?.trim()) {
      return { success: false, error: "يرجى اختيار المهنة" };
    }

    if (!formData.areaId?.trim()) {
      return { success: false, error: "يرجى اختيار المنطقة" };
    }

    const cleanPhone = sanitizePhoneNumber(formData.phone || "");
    if (!/^01[0125][0-9]{8}$/.test(cleanPhone)) {
      return {
        success: false,
        error: "رقم الهاتف غير صالح، يجب أن يكون رقم محمول مصري (01xxxxxxxxx)",
      };
    }

    const cleanWhatsapp = sanitizeWhatsappNumber(formData.whatsapp || "");
    if (!/^201[0125][0-9]{8}$/.test(cleanWhatsapp)) {
      return {
        success: false,
        error:
          "رقم الواتساب غير صالح، يجب أن يبدأ بـ 01 أو 201 ويتكون من أرقام صحيحة",
      };
    }

    const subscriptionDays =
      typeof formData.subscriptionDays === "number"
        ? formData.subscriptionDays
        : 30;

    if (subscriptionDays < 0 || subscriptionDays > 365) {
      return {
        success: false,
        error: "فترة الاشتراك يجب أن تكون بين 0 و 365 يوماً",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: newId, error } = await access.supabase.rpc(
      "admin_create_technician",
      {
        p_full_name: fullName,
        p_category_id: formData.categoryId,
        p_area_id: formData.areaId,
        p_phone: cleanPhone,
        p_whatsapp: cleanWhatsapp,
        p_bio: formData.bio?.trim() || null,
        p_avatar_url: formData.avatarUrl?.trim() || null,
        p_subscription_days: subscriptionDays,
      }
    );

    if (error) {
      console.error("Error creating admin-managed technician:", error.message);
      return {
        success: false,
        error: `فشل إنشاء حساب الصنايعي: ${error.message}`,
      };
    }

    revalidatePath("/technicians");
    revalidatePath("/");

    const { data: cat } = await access.supabase
      .from("categories")
      .select("slug")
      .eq("id", formData.categoryId)
      .maybeSingle();
    const tags = [
      "technician:" + (newId as string),
      "home:featured",
      "taxonomy:categories",
    ];
    if (cat?.slug) {
      tags.push(`category:${cat.slug}`);
    }
    await revalidateClientTags(tags);

    return {
      success: true,
      data: { id: newId as string },
    };
  } catch (err) {
    console.error("Exception in createTechnicianByAdminAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء إضافة الصنايعي",
    };
  }
}

/**
 * رفع الصورة الشخصية للصنايعي بصلاحيات الأدمن إلى Supabase Storage عبر السيرفر
 * لتجنب أخطاء CORS و Failed to fetch على الموبايل
 */
export async function uploadAdminAvatarAction(
  formData: FormData
): Promise<{ success: boolean; filePath?: string; error?: string }> {
  try {
    // 1) التحقق من الجلسة وصلاحيات الإدارة
    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    // 2) استخراج ملف الصورة والتحقق منه
    const file = formData.get("file") as File | null;
    if (!file || file.size <= 0) {
      return { success: false, error: "ملف الصورة مفقود أو غير صالح" };
    }

    // 3) سقف أمان الحجم في الخادم (1MB)
    if (file.size > 1024 * 1024) {
      return { success: false, error: "حجم الصورة يتجاوز الحد المسموح به" };
    }

    // 4) توليد مسار فريد للملف
    const uuid = crypto.randomUUID();
    const ext = file.type === "image/webp" ? "webp" : "jpg";
    const filePath = `admin-managed/${uuid}.${ext}`;

    // 5) تحويل الملف إلى Buffer ورفعه إلى مخزن avatars
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await access.supabase.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: file.type || "image/jpeg",
        upsert: true,
        cacheControl: "31536000",
      });

    if (uploadError) {
      return { success: false, error: `فشل رفع الصورة: ${uploadError.message}` };
    }

    return { success: true, filePath };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء رفع الصورة";
    return { success: false, error: msg };
  }
}
