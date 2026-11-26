"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import {
  isValidPositiveInt,
  mapMutationError,
  parseValidUuid,
  sanitizeStoragePath,
} from "@/lib/actions";
import {
  buildTechnicianCacheTags,
  resolveTechnicianCategorySlug,
} from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { sanitizePhoneNumber, sanitizeWhatsappNumber } from "@/lib/utils";
import type {
  CreateAdminTechnicianInput,
  TechnicianActionResult,
} from "./types";

const MAX_FULL_NAME_LENGTH = 100;
const MAX_BIO_LENGTH = 1000;

const AVATAR_PATH_REGEX =
  /^(admin-managed\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[a-zA-Z0-9._-]+)\.(jpg|jpeg|png|webp)$/i;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function matchesImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  switch (mimeType) {
    case "image/jpeg":
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    case "image/png":
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "image/webp":
      return (
        buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
      );
    default:
      return false;
  }
}

/**
 * تمديد اشتراك الصنايعي يدوياً بشكل ذري عبر RPC
 * إذا كان هناك طلب إيصال معلق، يرفض التمديد ويُلزم الأدمن باعتماده من قسم الاشتراكات
 */
export async function manualExtendSubscriptionAction(
  technicianId: string,
  days: number = 30
): Promise<TechnicianActionResult<{ subscription_ends_at: string }>> {
  try {
    const validTechnicianId = parseValidUuid(technicianId);
    if (!validTechnicianId) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    if (!isValidPositiveInt(days, 1, 365)) {
      return {
        success: false,
        error: "عدد أيام التمديد يجب أن يكون عدداً صحيحاً بين 1 و 365 يوماً",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: newEnd, error: rpcError } = await access.supabase.rpc(
      "extend_technician_subscription",
      {
        p_technician_id: validTechnicianId,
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
        error: mapMutationError(rpcError, "فشل تمديد الاشتراك", {
          "Pending subscription request exists":
            "يوجد طلب إيصال معلق لهذا الصنايعي. يرجى مراجعة واعتماد الإيصال من قسم الاشتراكات بدلاً من التمديد اليدوي.",
        }),
      };
    }

    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/");

    const techMeta = await resolveTechnicianCategorySlug(
      access.supabase,
      validTechnicianId
    );
    if (techMeta.error || techMeta.verificationStatus === "approved") {
      const tags = buildTechnicianCacheTags(
        validTechnicianId,
        techMeta.categorySlug,
        {
          includeListings: true,
          includeCategoriesTaxonomy: true,
        }
      );
      await revalidateClientTags(tags);
    }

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
    const fullName =
      typeof formData.fullName === "string" ? formData.fullName.trim() : "";
    if (!fullName || fullName.length < 2) {
      return { success: false, error: "الاسم الكامل مطلوب (حرفان على الأقل)" };
    }
    if (fullName.length > MAX_FULL_NAME_LENGTH) {
      return {
        success: false,
        error: `الاسم الكامل يجب ألا يتجاوز ${MAX_FULL_NAME_LENGTH} حرف`,
      };
    }

    const trimmedBio =
      typeof formData.bio === "string" ? formData.bio.trim() : "";
    if (trimmedBio.length > MAX_BIO_LENGTH) {
      return {
        success: false,
        error: `النبذة المختصرة يجب ألا تتجاوز ${MAX_BIO_LENGTH} حرف`,
      };
    }

    const categoryId = parseValidUuid(formData.categoryId);
    if (!categoryId) {
      return { success: false, error: "يرجى اختيار مهنة صالحة" };
    }

    const areaId = parseValidUuid(formData.areaId);
    if (!areaId) {
      return { success: false, error: "يرجى اختيار منطقة صالحة" };
    }

    const cleanPhone = sanitizePhoneNumber(
      typeof formData.phone === "string" ? formData.phone : ""
    );
    if (!/^01[0125][0-9]{8}$/.test(cleanPhone)) {
      return {
        success: false,
        error: "رقم الهاتف غير صالح، يجب أن يكون رقم محمول مصري (01xxxxxxxxx)",
      };
    }

    const cleanWhatsapp = sanitizeWhatsappNumber(
      typeof formData.whatsapp === "string" ? formData.whatsapp : ""
    );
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

    if (!isValidPositiveInt(subscriptionDays, 0, 365)) {
      return {
        success: false,
        error: "فترة الاشتراك يجب أن تكون عدداً صحيحاً بين 0 و 365 يوماً",
      };
    }

    let safeAvatarUrl: string | null = null;
    const trimmedAvatar =
      typeof formData.avatarUrl === "string" ? formData.avatarUrl.trim() : "";
    if (trimmedAvatar) {
      const sanitized = sanitizeStoragePath(trimmedAvatar);
      if (!sanitized || !AVATAR_PATH_REGEX.test(sanitized)) {
        return { success: false, error: "مسار الصورة الشخصية غير صالح" };
      }
      safeAvatarUrl = sanitized;
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: newId, error } = await access.supabase.rpc(
      "admin_create_technician",
      {
        p_full_name: fullName,
        p_category_id: categoryId,
        p_area_id: areaId,
        p_phone: cleanPhone,
        p_whatsapp: cleanWhatsapp,
        p_bio: trimmedBio || null,
        p_avatar_url: safeAvatarUrl,
        p_subscription_days: subscriptionDays,
      }
    );

    if (error) {
      console.error("Error creating admin-managed technician:", error.message);
      if (safeAvatarUrl && safeAvatarUrl.startsWith("admin-managed/")) {
        const { error: cleanupError } = await access.supabase.storage
          .from("avatars")
          .remove([safeAvatarUrl]);
        if (cleanupError) {
          console.error(
            "Failed to clean up orphaned admin avatar:",
            cleanupError.message
          );
        }
      }
      return {
        success: false,
        error: mapMutationError(error, "فشل إنشاء حساب الصنايعي"),
      };
    }

    revalidatePath("/technicians");
    revalidatePath("/");

    const { data: cat, error: catError } = await access.supabase
      .from("categories")
      .select("slug")
      .eq("id", categoryId)
      .maybeSingle();

    if (catError) {
      console.error(
        "Error resolving category slug for new technician:",
        catError.message
      );
    }

    const tags = buildTechnicianCacheTags(
      newId as string,
      cat?.slug ?? null,
      { includeListings: true, includeCategoriesTaxonomy: true }
    );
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
): Promise<TechnicianActionResult<{ filePath: string }>> {
  try {
    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const rawFile = formData.get("file");
    if (!(rawFile instanceof File) || rawFile.size <= 0) {
      return { success: false, error: "ملف الصورة مفقود أو غير صالح" };
    }

    if (rawFile.size > 400 * 1024) {
      return {
        success: false,
        error: "حجم الصورة يتجاوز الحد المسموح به (400 كيلوبايت)",
      };
    }

    const mimeType = rawFile.type.toLowerCase();
    const ext = MIME_TO_EXT[mimeType];
    if (!ext) {
      return {
        success: false,
        error: "صيغة الصورة غير مدعومة، يُسمح بـ JPG أو PNG أو WebP فقط",
      };
    }

    const arrayBuffer = await rawFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!matchesImageMagicBytes(buffer, mimeType)) {
      return {
        success: false,
        error: "محتوى الملف لا يتطابق مع صيغة الصورة المسموح بها",
      };
    }

    const uuid = crypto.randomUUID();
    const filePath = `admin-managed/${uuid}.${ext}`;

    const { error: uploadError } = await access.supabase.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: true,
        cacheControl: "31536000",
      });

    if (uploadError) {
      console.error("Error uploading admin avatar:", uploadError.message);
      return { success: false, error: "فشل رفع الصورة إلى الخادم" };
    }

    return { success: true, data: { filePath } };
  } catch (err: unknown) {
    console.error("Exception in uploadAdminAvatarAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء رفع الصورة",
    };
  }
}

/**
 * حذف نهائي محمي لسجل صنايعي مضاف إدارياً فقط (user_id IS NULL)
 * ينظف الصورة الشخصية من avatars ويبطل وسوم كاش الدليل العام بدقة
 */
export async function deleteUnclaimedTechnicianAction(
  technicianId: string
): Promise<TechnicianActionResult<void>> {
  try {
    const validId = parseValidUuid(technicianId);
    if (!validId) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase.rpc(
      "admin_delete_unclaimed_technician",
      {
        p_technician_id: validId,
      }
    );

    if (error) {
      console.error("Error deleting unclaimed technician:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل حذف حساب الصنايعي"),
      };
    }

    const payload = (data && typeof data === "object" ? data : {}) as {
      avatar_url?: unknown;
      category_slug?: unknown;
      was_publicly_visible?: unknown;
    };

    const rawAvatarPath =
      typeof payload.avatar_url === "string" ? payload.avatar_url : null;
    const safeAvatarPath = sanitizeStoragePath(rawAvatarPath);
    if (safeAvatarPath) {
      const { error: removeError } = await access.supabase.storage
        .from("avatars")
        .remove([safeAvatarPath]);
      if (removeError) {
        console.error(
          "Failed to remove deleted technician avatar from storage:",
          removeError.message
        );
      }
    }

    revalidatePath("/technicians");
    revalidatePath("/");
    revalidatePath("/subscriptions");
    revalidatePath("/reviews");

    const categorySlug =
      typeof payload.category_slug === "string" ? payload.category_slug : null;
    const tags = buildTechnicianCacheTags(validId, categorySlug, {
      includeListings: true,
      includeCategoriesTaxonomy: Boolean(payload.was_publicly_visible),
    });
    await revalidateClientTags(tags);

    return { success: true };
  } catch (err) {
    console.error("Exception in deleteUnclaimedTechnicianAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حذف حساب الصنايعي",
    };
  }
}
