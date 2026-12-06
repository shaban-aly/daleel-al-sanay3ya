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
  extractRelationSlug,
  resolveTechnicianCategorySlug,
} from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { buildAvatarUrl } from "@/lib/storage";
import { sanitizePhoneNumber, sanitizeWhatsappNumber } from "@/lib/utils";
import type {
  CreateAdminTechnicianInput,
  TechnicianActionResult,
  UpdateAdminTechnicianInput,
} from "./types";

const MAX_FULL_NAME_LENGTH = 100;
const MAX_BIO_LENGTH = 1000;

const AVATAR_PATH_REGEX =
  /^(admin-managed\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|technicians\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[a-zA-Z0-9._-]+)\.(jpg|jpeg|png|webp)$/i;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

interface ValidatedTechnicianFields {
  fullName: string;
  categoryId: string;
  areaId: string;
  cleanPhone: string;
  cleanWhatsapp: string;
  trimmedBio: string;
  safeAvatarUrl: string | null;
}

function validateTechnicianFields(
  input: {
    fullName: unknown;
    categoryId: unknown;
    areaId: unknown;
    phone: unknown;
    whatsapp: unknown;
    bio?: unknown;
    avatarUrl?: unknown;
  },
  existingAvatarPath?: string | null
):
  | { ok: true; data: ValidatedTechnicianFields }
  | { ok: false; error: string } {
  const fullName =
    typeof input.fullName === "string" ? input.fullName.trim() : "";
  if (!fullName || fullName.length < 2) {
    return { ok: false, error: "الاسم الكامل مطلوب (حرفان على الأقل)" };
  }
  if (fullName.length > MAX_FULL_NAME_LENGTH) {
    return {
      ok: false,
      error: `الاسم الكامل يجب ألا يتجاوز ${MAX_FULL_NAME_LENGTH} حرف`,
    };
  }

  const trimmedBio = typeof input.bio === "string" ? input.bio.trim() : "";
  if (trimmedBio.length > MAX_BIO_LENGTH) {
    return {
      ok: false,
      error: `النبذة المختصرة يجب ألا تتجاوز ${MAX_BIO_LENGTH} حرف`,
    };
  }

  const categoryId = parseValidUuid(input.categoryId);
  if (!categoryId) {
    return { ok: false, error: "يرجى اختيار مهنة صالحة" };
  }

  const areaId = parseValidUuid(input.areaId);
  if (!areaId) {
    return { ok: false, error: "يرجى اختيار منطقة صالحة" };
  }

  const cleanPhone = sanitizePhoneNumber(
    typeof input.phone === "string" ? input.phone : ""
  );
  if (!/^01[0125][0-9]{8}$/.test(cleanPhone)) {
    return {
      ok: false,
      error: "رقم الهاتف غير صالح، يجب أن يكون رقم محمول مصري (01xxxxxxxxx)",
    };
  }

  const cleanWhatsapp = sanitizeWhatsappNumber(
    typeof input.whatsapp === "string" ? input.whatsapp : ""
  );
  if (!/^201[0125][0-9]{8}$/.test(cleanWhatsapp)) {
    return {
      ok: false,
      error:
        "رقم الواتساب غير صالح، يجب أن يبدأ بـ 01 أو 201 ويتكون من أرقام صحيحة",
    };
  }

  let safeAvatarUrl: string | null = null;
  const trimmedAvatar =
    typeof input.avatarUrl === "string" ? input.avatarUrl.trim() : "";
  if (trimmedAvatar) {
    const sanitized = sanitizeStoragePath(trimmedAvatar);
    const isUnchangedExisting =
      Boolean(existingAvatarPath) && sanitized === existingAvatarPath;
    if (
      !sanitized ||
      (!AVATAR_PATH_REGEX.test(sanitized) && !isUnchangedExisting)
    ) {
      return { ok: false, error: "مسار الصورة الشخصية غير صالح" };
    }
    safeAvatarUrl = sanitized;
  }

  return {
    ok: true,
    data: {
      fullName,
      categoryId,
      areaId,
      cleanPhone,
      cleanWhatsapp,
      trimmedBio,
      safeAvatarUrl,
    },
  };
}

type AdminSupabaseClient = Extract<
  Awaited<ReturnType<typeof verifyAdminAccess>>,
  { ok: true }
>["supabase"];

async function removePathsFromStorage(
  supabase: AdminSupabaseClient,
  bucket: "avatars" | "id-cards" | "receipts",
  paths: Array<string | null | undefined>,
  logLabel: string
): Promise<void> {
  const validPaths = Array.from(
    new Set(
      paths
        .map((path) => sanitizeStoragePath(path))
        .filter((path): path is string => Boolean(path))
    )
  );
  if (validPaths.length === 0) return;

  try {
    const { error: removeError } = await supabase.storage
      .from(bucket)
      .remove(validPaths);
    if (removeError) {
      console.error(logLabel, removeError.message);
    }
  } catch (err) {
    console.error(logLabel, err);
  }
}

async function removeAvatarFromStorage(
  supabase: AdminSupabaseClient,
  path: string | null | undefined,
  logLabel: string
): Promise<void> {
  await removePathsFromStorage(supabase, "avatars", [path], logLabel);
}

async function cleanupUnreferencedAdminAvatar(
  supabase: AdminSupabaseClient,
  candidate: unknown,
  existingAvatarPath?: string | null
): Promise<void> {
  const raw = typeof candidate === "string" ? candidate.trim() : "";
  const sanitized = sanitizeStoragePath(raw);
  if (
    !sanitized ||
    !sanitized.startsWith("admin-managed/") ||
    !AVATAR_PATH_REGEX.test(sanitized)
  ) {
    return;
  }

  if (existingAvatarPath !== undefined) {
    if (sanitized === existingAvatarPath) return;
  } else {
    const { data, error } = await supabase
      .from("technicians")
      .select("id")
      .eq("avatar_url", sanitized)
      .limit(1)
      .maybeSingle();
    if (error || data) return;
  }

  await removeAvatarFromStorage(
    supabase,
    sanitized,
    "Failed to clean up orphaned admin avatar:"
  );
}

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
    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const validated = validateTechnicianFields(formData);
    if (!validated.ok) {
      await cleanupUnreferencedAdminAvatar(access.supabase, formData.avatarUrl);
      return { success: false, error: validated.error };
    }
    const {
      fullName,
      categoryId,
      areaId,
      cleanPhone,
      cleanWhatsapp,
      trimmedBio,
      safeAvatarUrl,
    } = validated.data;

    const subscriptionDays =
      typeof formData.subscriptionDays === "number"
        ? formData.subscriptionDays
        : 30;

    if (!isValidPositiveInt(subscriptionDays, 0, 365)) {
      await cleanupUnreferencedAdminAvatar(access.supabase, safeAvatarUrl);
      return {
        success: false,
        error: "فترة الاشتراك يجب أن تكون عدداً صحيحاً بين 0 و 365 يوماً",
      };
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
      await cleanupUnreferencedAdminAvatar(access.supabase, safeAvatarUrl);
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
 * تعديل بيانات صنايعي (الاسم، المهنة، المنطقة، الهاتف، الواتساب، النبذة، والصورة) بصلاحيات الأدمن
 */
export async function updateTechnicianByAdminAction(
  input: UpdateAdminTechnicianInput
): Promise<
  TechnicianActionResult<{
    updatedAt: string;
    avatarUrl: string | null;
    fullAvatarUrl: string | null;
  }>
> {
  try {
    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const validId = parseValidUuid(input.id);
    if (!validId) {
      await cleanupUnreferencedAdminAvatar(access.supabase, input.avatarUrl);
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const { data: existing, error: fetchError } = await access.supabase
      .from("technicians")
      .select(
        "id, category_id, area_id, avatar_url, verification_status, is_active, subscription_ends_at, categories(slug)"
      )
      .eq("id", validId)
      .maybeSingle();

    if (fetchError) {
      console.error("Error fetching technician before update:", fetchError.message);
      await cleanupUnreferencedAdminAvatar(access.supabase, input.avatarUrl);
      return {
        success: false,
        error: mapMutationError(fetchError, "فشل التحقق من بيانات الصنايعي"),
      };
    }

    if (!existing) {
      await cleanupUnreferencedAdminAvatar(access.supabase, input.avatarUrl);
      return { success: false, error: "الصنايعي غير موجود" };
    }

    const existingAvatarPath = sanitizeStoragePath(existing.avatar_url);

    const validated = validateTechnicianFields(input, existingAvatarPath);
    if (!validated.ok) {
      await cleanupUnreferencedAdminAvatar(
        access.supabase,
        input.avatarUrl,
        existingAvatarPath
      );
      return { success: false, error: validated.error };
    }
    const {
      fullName,
      categoryId,
      areaId,
      cleanPhone,
      cleanWhatsapp,
      trimmedBio,
      safeAvatarUrl,
    } = validated.data;

    const { data: updated, error: updateError } = await access.supabase
      .from("technicians")
      .update({
        full_name: fullName,
        category_id: categoryId,
        area_id: areaId,
        phone: cleanPhone,
        whatsapp: cleanWhatsapp,
        bio: trimmedBio || null,
        avatar_url: safeAvatarUrl,
      })
      .eq("id", validId)
      .select("id, updated_at, categories(slug)")
      .maybeSingle();

    if (updateError || !updated) {
      if (updateError) {
        console.error("Error updating technician by admin:", updateError.message);
      }
      await cleanupUnreferencedAdminAvatar(
        access.supabase,
        safeAvatarUrl,
        existingAvatarPath
      );
      return {
        success: false,
        error: updateError
          ? mapMutationError(updateError, "فشل تحديث بيانات الصنايعي")
          : "الصنايعي غير موجود",
      };
    }

    if (existingAvatarPath && existingAvatarPath !== safeAvatarUrl) {
      await removeAvatarFromStorage(
        access.supabase,
        existingAvatarPath,
        "Failed to remove old technician avatar from storage:"
      );
    }

    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/");
    revalidatePath("/reviews");

    const wasVisible =
      existing.verification_status === "approved" &&
      existing.is_active &&
      Boolean(existing.subscription_ends_at) &&
      new Date(existing.subscription_ends_at as string).getTime() > Date.now();

    const oldSlug = extractRelationSlug(existing.categories);
    const newSlug = extractRelationSlug(updated.categories);
    const categoryChanged = existing.category_id !== categoryId;

    const tags = buildTechnicianCacheTags(validId, newSlug, {
      includeListings: true,
      includeCategoriesTaxonomy: categoryChanged && Boolean(wasVisible),
    });
    if (oldSlug && oldSlug !== newSlug) {
      tags.push(`category:${oldSlug}`);
    }
    await revalidateClientTags(tags);

    return {
      success: true,
      data: {
        updatedAt:
          typeof updated.updated_at === "string"
            ? updated.updated_at
            : new Date().toISOString(),
        avatarUrl: safeAvatarUrl,
        fullAvatarUrl: buildAvatarUrl(safeAvatarUrl),
      },
    };
  } catch (err) {
    console.error("Exception in updateTechnicianByAdminAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تعديل بيانات الصنايعي",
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
 * تنظيف صورة مرفوعة مؤقتاً من مسار admin-managed عند إلغاء النموذج أو استبدال الصورة
 */
export async function cleanupOrphanedAdminAvatarAction(
  filePath: string
): Promise<TechnicianActionResult<void>> {
  try {
    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    await cleanupUnreferencedAdminAvatar(access.supabase, filePath);
    return { success: true };
  } catch (err: unknown) {
    console.error("Exception in cleanupOrphanedAdminAvatarAction:", err);
    return { success: false, error: "تعذر تنظيف الصورة المؤقتة" };
  }
}

/**
 * حذف نهائي محمي لسجل أي صنايعي عبر admin_delete_technician
 * ينظف الصورة الشخصية والبطاقة والإيصالات من Storage ويبطل وسوم كاش الدليل العام بدقة
 */
export async function deleteTechnicianAction(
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
      "admin_delete_technician",
      {
        p_technician_id: validId,
      }
    );

    if (error) {
      console.error("Error deleting technician:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل حذف حساب الصنايعي"),
      };
    }

    const payload = (data && typeof data === "object" ? data : {}) as {
      avatar_url?: unknown;
      id_card_path?: unknown;
      receipt_paths?: unknown;
      category_slug?: unknown;
      was_publicly_visible?: unknown;
    };

    const avatarPath =
      typeof payload.avatar_url === "string" ? payload.avatar_url : null;
    const idCardPath =
      typeof payload.id_card_path === "string" ? payload.id_card_path : null;
    const receiptPaths = Array.isArray(payload.receipt_paths)
      ? payload.receipt_paths.filter(
          (item): item is string => typeof item === "string"
        )
      : [];

    await Promise.all([
      removePathsFromStorage(
        access.supabase,
        "avatars",
        [avatarPath],
        "Failed to remove deleted technician avatar from storage:"
      ),
      removePathsFromStorage(
        access.supabase,
        "id-cards",
        [idCardPath],
        "Failed to remove deleted technician ID card from storage:"
      ),
      removePathsFromStorage(
        access.supabase,
        "receipts",
        receiptPaths,
        "Failed to remove deleted technician receipts from storage:"
      ),
    ]);

    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/reviews");
    revalidatePath("/");

    if (Boolean(payload.was_publicly_visible)) {
      const categorySlug =
        typeof payload.category_slug === "string" ? payload.category_slug : null;
      const tags = buildTechnicianCacheTags(validId, categorySlug, {
        includeListings: true,
        includeCategoriesTaxonomy: true,
      });
      await revalidateClientTags(tags);
    }

    return { success: true };
  } catch (err) {
    console.error("Exception in deleteTechnicianAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حذف حساب الصنايعي",
    };
  }
}

export const deleteUnclaimedTechnicianAction = deleteTechnicianAction;

/**
 * إلغاء اشتراك الصنايعي يدوياً وإغلاق أي طلبات تجديد معلقة
 */
export async function cancelTechnicianSubscriptionAction(
  technicianId: string,
  adminNote?: string
): Promise<TechnicianActionResult<{ subscription_ends_at: string }>> {
  try {
    const validId = parseValidUuid(technicianId);
    if (!validId) {
      return { success: false, error: "معرف الصنايعي غير صالح" };
    }

    const trimmedNote = adminNote?.trim() || null;
    if (trimmedNote && trimmedNote.length > 1000) {
      return {
        success: false,
        error: "ملاحظة الإدارة يجب ألا تتجاوز 1000 حرف",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase.rpc(
      "admin_cancel_technician_subscription",
      {
        p_technician_id: validId,
        p_admin_note: trimmedNote,
      }
    );

    if (error) {
      console.error("Error cancelling technician subscription:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل إلغاء اشتراك الصنايعي"),
      };
    }

    const payload = (data && typeof data === "object" ? data : {}) as {
      subscription_ends_at?: unknown;
      category_slug?: unknown;
      was_publicly_visible?: unknown;
    };

    const subscriptionEndsAt =
      typeof payload.subscription_ends_at === "string"
        ? payload.subscription_ends_at
        : new Date().toISOString();

    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/");

    if (Boolean(payload.was_publicly_visible)) {
      const categorySlug =
        typeof payload.category_slug === "string" ? payload.category_slug : null;
      const tags = buildTechnicianCacheTags(validId, categorySlug, {
        includeListings: true,
        includeCategoriesTaxonomy: true,
      });
      await revalidateClientTags(tags);
    }

    return {
      success: true,
      data: { subscription_ends_at: subscriptionEndsAt },
    };
  } catch (err) {
    console.error("Exception in cancelTechnicianSubscriptionAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء إلغاء اشتراك الصنايعي",
    };
  }
}
