"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { getSignedUrl } from "@/lib/storage";
import { revalidateClientTags } from "@/lib/revalidate-client";

export interface TechnicianActionResult<T = unknown> {
  success: boolean;
  error?: string;
  data?: T;
}

/**
 * استخراج الـ slug بأمان تام وبدون أي استخدام لـ any
 */
function getCategorySlug(tech: unknown): string | null {
  if (!tech || typeof tech !== "object") return null;
  const categories = (tech as { categories?: unknown }).categories;
  if (!categories || typeof categories !== "object") return null;

  if (Array.isArray(categories)) {
    const first = categories[0] as { slug?: unknown } | undefined;
    return typeof first?.slug === "string" ? first.slug : null;
  }

  const obj = categories as { slug?: unknown };
  return typeof obj.slug === "string" ? obj.slug : null;
}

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

    const supabase = await createServerClient();
    const { data: tech } = await supabase
      .from("technicians")
      .select("category_id, categories(slug)")
      .eq("id", id)
      .maybeSingle();

    const { data, error } = await supabase.rpc("approve_technician", {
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

    const supabase = await createServerClient();
    const { data: tech } = await supabase
      .from("technicians")
      .select("category_id, categories(slug)")
      .eq("id", id)
      .maybeSingle();

    const { error } = await supabase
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
    const categorySlug = getCategorySlug(tech);
    const tags = ["technician:" + id, "home:featured", "taxonomy:categories"];
    if (categorySlug) {
      tags.push(`category:${categorySlug}`);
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

    const nextStatus = !currentStatus;
    const supabase = await createServerClient();
    const { error } = await supabase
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
    const { data: tech } = await supabase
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

    const supabase = await createServerClient();

    // 1) فحص استباقي: هل يوجد طلب إيصال معلق لهذا الصنايعي؟
    const { data: pendingRequests, error: checkError } = await supabase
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
    const { data: newEnd, error: rpcError } = await supabase.rpc(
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
    const { data: tech } = await supabase
      .from("technicians")
      .select("category_id, categories(slug)")
      .eq("id", technicianId)
      .maybeSingle();
    const categorySlug = getCategorySlug(tech);
    const tags = ["technician:" + technicianId, "home:featured", "taxonomy:categories"];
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
 * توليد رابط موقع وآمن لمعاينة صورة بطاقة الرقم القومي من المتصفح
 */
export async function getSignedIdCardUrlAction(
  idCardPath: string | null
): Promise<TechnicianActionResult<string>> {
  try {
    if (!idCardPath) {
      return { success: false, error: "مسار صورة البطاقة غير متوفر" };
    }

    const supabase = await createServerClient();
    const url = await getSignedUrl("id-cards", idCardPath, 300, supabase);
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
 * دالة مساعدة لتحويل الأرقام المشرقية (٠-٩) إلى أرقام لاتينية (0-9)
 */
function normalizeDigits(str: string): string {
  const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  return str.replace(/[٠-٩]/g, (w) => String(arabicDigits.indexOf(w)));
}

/**
 * تطهير رقم الهاتف المحمول المصري بصيغة محلية موحدة (01xxxxxxxxx)
 */
function sanitizePhoneNumber(input: string): string {
  let cleaned = normalizeDigits(input.trim()).replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+20")) {
    cleaned = "0" + cleaned.slice(3);
  } else if (cleaned.startsWith("0020")) {
    cleaned = "0" + cleaned.slice(4);
  } else if (cleaned.startsWith("20") && cleaned.length === 12) {
    cleaned = "0" + cleaned.slice(2);
  } else if (
    !cleaned.startsWith("0") &&
    cleaned.length === 10 &&
    /^(10|11|12|15)/.test(cleaned)
  ) {
    cleaned = "0" + cleaned;
  }
  return cleaned;
}

/**
 * تطهير رقم الواتساب الموحد بصيغة دولية صالحة لروابط wa.me (201xxxxxxxxx)
 */
function sanitizeWhatsappNumber(input: string): string {
  let cleaned = normalizeDigits(input.trim()).replace(/[^\d]/g, "");
  if (cleaned.startsWith("0020")) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith("01") && cleaned.length === 11) {
    cleaned = "20" + cleaned.slice(1);
  } else if (cleaned.startsWith("1") && cleaned.length === 10) {
    cleaned = "20" + cleaned;
  }
  return cleaned;
}

export interface CreateAdminTechnicianInput {
  fullName: string;
  categoryId: string;
  areaId: string;
  phone: string;
  whatsapp: string;
  bio?: string;
  avatarUrl?: string;
  subscriptionDays?: number;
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
        error: "رقم الواتساب غير صالح، يجب أن يبدأ بـ 01 أو 201 ويتكون من أرقام صحيحة",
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

    const supabase = await createServerClient();
    const { data: newId, error } = await supabase.rpc(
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

    const { data: cat } = await supabase
      .from("categories")
      .select("slug")
      .eq("id", formData.categoryId)
      .maybeSingle();
    const tags = ["technician:" + (newId as string), "home:featured", "taxonomy:categories"];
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
    const supabase = await createServerClient();

    // 1) التحقق من صلاحيات الإدارة عبر RPC
    const { data: isAdmin, error: adminCheckError } = await supabase.rpc("is_admin");
    if (adminCheckError || !isAdmin) {
      return { success: false, error: "غير مصرح، يتطلب صلاحيات الإدارة" };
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

    const { error: uploadError } = await supabase.storage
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
