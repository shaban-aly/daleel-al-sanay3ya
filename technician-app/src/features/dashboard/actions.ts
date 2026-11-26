"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { buildTechnicianCacheTags, extractRelationSlug } from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import {
  AVATARS_BUCKET_LIMIT_BYTES,
  deleteUnreferencedStorageObject,
  detectImageMimeFromBytes,
  ID_CARDS_BUCKET_LIMIT_BYTES,
  RECEIPTS_BUCKET_LIMIT_BYTES,
  uploadValidatedStorageImage,
} from "@/lib/storage";
import {
  isValidUuid,
  sanitizeEgyptianPhone,
  sanitizeEgyptianWhatsapp,
} from "@/lib/utils";
import {
  isTechnicianEmailVerified,
  verifyTechnicianExclusiveRole,
} from "@/features/auth";
import type {
  ProfileUpdateActionState,
  RenewalRequestActionState,
  ReuploadIdCardActionState,
} from "./types";

const MIME_TO_EXT: Record<"image/jpeg" | "image/png" | "image/webp", string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const TECH_ACTION_SELECT =
  "id, user_id, verification_status, is_active, subscription_ends_at, avatar_url, id_card_path, category_id, area_id, categories(slug, is_active), areas(is_active)";

function extractIsActive(relation: unknown): boolean {
  if (!relation || typeof relation !== "object") return false;
  if (Array.isArray(relation)) {
    return extractIsActive(relation[0]);
  }
  return Boolean((relation as { is_active?: unknown }).is_active);
}

async function ensureVerifiedTechSession() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false as const, error: "انتهت جلستك الحالية، يرجى تسجيل الدخول." };
  }

  const verified = await isTechnicianEmailVerified(
    supabase,
    user.email_confirmed_at
  );
  if (!verified) {
    return { ok: false as const, error: "يرجى تأكيد بريدك الإلكتروني أولاً." };
  }

  const roleCheck = await verifyTechnicianExclusiveRole(supabase);
  if (!roleCheck.allowed) {
    return {
      ok: false as const,
      error: "هذا الحساب غير مصرح له بتنفيذ هذا الإجراء.",
    };
  }

  return { ok: true as const, supabase, user };
}

export async function updateProfileAction(
  _prevState: ProfileUpdateActionState,
  formData: FormData
): Promise<ProfileUpdateActionState> {
  const session = await ensureVerifiedTechSession();
  if (!session.ok) return { error: session.error };
  const { supabase, user } = session;

  const { data: tech, error: fetchError } = await supabase
    .from("technicians")
    .select(TECH_ACTION_SELECT)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !tech) {
    return { error: "تعذر العثور على ملف الصنايعي الحالي." };
  }

  const isApproved = tech.verification_status === "approved";
  const areaId = String(formData.get("areaId") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();
  const sameAsPhone = formData.get("sameAsPhone") === "on";
  const rawWhatsapp = String(formData.get("whatsapp") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  const fullName = String(formData.get("fullName") || "").trim();
  const categoryId = String(formData.get("categoryId") || "").trim();
  const avatarEntry = formData.get("avatar");

  const fieldErrors: ProfileUpdateActionState["fieldErrors"] = {};

  if (!isApproved) {
    if (fullName.length < 3 || fullName.length > 100) {
      fieldErrors.fullName = "يرجى إدخال الاسم الكامل (من 3 إلى 100 حرف).";
    }
    if (!isValidUuid(categoryId)) {
      fieldErrors.categoryId = "يرجى اختيار المهنة من القائمة.";
    }
  }

  if (!isValidUuid(areaId)) {
    fieldErrors.areaId = "يرجى اختيار المنطقة من القائمة.";
  }

  const normalizedPhone = sanitizeEgyptianPhone(rawPhone);
  if (!normalizedPhone) {
    fieldErrors.phone =
      "يرجى إدخال رقم موبايل مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).";
  }

  const whatsappInput = sameAsPhone ? normalizedPhone ?? rawPhone : rawWhatsapp;
  const normalizedWhatsapp = sanitizeEgyptianWhatsapp(whatsappInput);
  if (!normalizedWhatsapp) {
    fieldErrors.whatsapp = sameAsPhone
      ? "يرجى إدخال رقم موبايل صحيح لاستخدامه في الواتساب."
      : "يرجى إدخال رقم واتساب مصري صحيح.";
  }

  if (bio.length > 500) {
    fieldErrors.bio = "النبذة المختصرة يجب ألا تتجاوز 500 حرف.";
  }

  const avatarFile =
    avatarEntry instanceof File && avatarEntry.size > 0 ? avatarEntry : null;

  let avatarExt: string | null = null;
  if (avatarFile) {
    if (avatarFile.size > AVATARS_BUCKET_LIMIT_BYTES) {
      fieldErrors.avatar =
        "حجم الصورة الشخصية يتجاوز 500 كيلوبايت. يرجى اختيار صورة أصغر.";
    } else {
      const header = new Uint8Array(await avatarFile.slice(0, 16).arrayBuffer());
      const mime = detectImageMimeFromBytes(header);
      if (!mime) {
        fieldErrors.avatar =
          "صيغة الصورة الشخصية غير مدعومة. يرجى اختيار صورة JPG أو PNG أو WebP.";
      } else {
        avatarExt = MIME_TO_EXT[mime];
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const { data: areaRow } = await supabase
    .from("areas")
    .select("id, is_active")
    .eq("id", areaId)
    .eq("is_active", true)
    .maybeSingle();

  if (!areaRow) {
    return { fieldErrors: { areaId: "المنطقة المختارة غير متاحة حالياً." } };
  }

  if (!isApproved) {
    const { data: catRow } = await supabase
      .from("categories")
      .select("id")
      .eq("id", categoryId)
      .eq("is_active", true)
      .maybeSingle();
    if (!catRow) {
      return { fieldErrors: { categoryId: "المهنة المختارة غير متاحة حالياً." } };
    }
  }

  let uploadedAvatarPath: string | null = null;
  if (avatarFile && avatarExt) {
    const targetPath = `${user.id}/${crypto.randomUUID()}.${avatarExt}`;
    const uploadRes = await uploadValidatedStorageImage({
      client: supabase,
      bucket: "avatars",
      path: targetPath,
      file: avatarFile,
      maxBytes: AVATARS_BUCKET_LIMIT_BYTES,
      cacheControl: "31536000",
    });

    if (!uploadRes.ok) {
      return { fieldErrors: { avatar: uploadRes.error } };
    }
    uploadedAvatarPath = uploadRes.filePath;
  }

  const updatePayload: Record<string, unknown> = {
    area_id: areaId,
    phone: normalizedPhone!,
    whatsapp: normalizedWhatsapp!,
    bio: bio || null,
  };

  if (!isApproved) {
    updatePayload.full_name = fullName;
    updatePayload.category_id = categoryId;
  }

  if (uploadedAvatarPath) {
    updatePayload.avatar_url = uploadedAvatarPath;
  }

  const { error: updateError } = await supabase
    .from("technicians")
    .update(updatePayload)
    .eq("id", tech.id)
    .eq("user_id", user.id);

  if (updateError) {
    if (uploadedAvatarPath) {
      await deleteUnreferencedStorageObject(
        supabase,
        "avatars",
        uploadedAvatarPath,
        `${user.id}/`
      );
    }
    console.error("[dashboard/actions] Profile update error:", updateError.message);
    return { error: "تعذر حفظ التعديلات حالياً، يرجى المحاولة مرة أخرى." };
  }

  if (
    uploadedAvatarPath &&
    tech.avatar_url &&
    tech.avatar_url !== uploadedAvatarPath
  ) {
    await deleteUnreferencedStorageObject(
      supabase,
      "avatars",
      tech.avatar_url,
      `${user.id}/`
    );
  }

  const subEndMs = tech.subscription_ends_at
    ? new Date(tech.subscription_ends_at).getTime()
    : NaN;
  const isSubscriptionActive = Number.isFinite(subEndMs) && subEndMs > Date.now();
  const wasCategoryActive = extractIsActive(tech.categories);
  const wasAreaActive = extractIsActive(tech.areas);
  const wasVisible =
    isApproved &&
    tech.is_active &&
    isSubscriptionActive &&
    wasCategoryActive &&
    wasAreaActive;

  if (isApproved && tech.is_active && isSubscriptionActive && (wasVisible || areaRow.is_active)) {
    const categorySlug = extractRelationSlug(tech.categories);
    await revalidateClientTags(
      buildTechnicianCacheTags(tech.id, categorySlug, {
        includeListings: true,
        includeCategoriesTaxonomy: false,
      })
    );
  }

  revalidatePath("/dashboard");
  return { success: "تم حفظ تعديلات بياناتك بنجاح." };
}

export async function reuploadRejectedIdCardAction(
  _prevState: ReuploadIdCardActionState,
  formData: FormData
): Promise<ReuploadIdCardActionState> {
  const session = await ensureVerifiedTechSession();
  if (!session.ok) return { error: session.error };
  const { supabase, user } = session;

  const { data: tech, error: fetchError } = await supabase
    .from("technicians")
    .select("id, user_id, verification_status, id_card_path")
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !tech) {
    return { error: "تعذر العثور على ملف الصنايعي." };
  }

  if (tech.verification_status !== "rejected") {
    return { error: "لا يمكن إعادة رفع البطاقة إلا إذا كانت الحالة مرفوضة." };
  }

  const fileEntry = formData.get("idCard");
  const idCardFile = fileEntry instanceof File ? fileEntry : null;
  if (!idCardFile || idCardFile.size <= 0) {
    return {
      fieldErrors: {
        idCard: "يرجى اختيار أو تصوير صورة البطاقة الجديدة أولاً.",
      },
    };
  }

  if (idCardFile.size > ID_CARDS_BUCKET_LIMIT_BYTES) {
    return {
      fieldErrors: {
        idCard:
          "حجم الصورة يتجاوز الحد المسموح (500 كيلوبايت). يرجى اختيار صورة أخرى.",
      },
    };
  }

  const header = new Uint8Array(await idCardFile.slice(0, 16).arrayBuffer());
  const mime = detectImageMimeFromBytes(header);
  if (!mime) {
    return {
      fieldErrors: {
        idCard:
          "صيغة الصورة غير مدعومة (أو HEIC). يرجى اختيار JPG أو PNG أو WebP.",
      },
    };
  }

  const ext = MIME_TO_EXT[mime];
  const uploadPath = `${user.id}/id-card-${crypto.randomUUID()}.${ext}`;
  const uploadRes = await uploadValidatedStorageImage({
    client: supabase,
    bucket: "id-cards",
    path: uploadPath,
    file: idCardFile,
    maxBytes: ID_CARDS_BUCKET_LIMIT_BYTES,
  });

  if (!uploadRes.ok) {
    return { error: uploadRes.error };
  }

  const { error: updateError } = await supabase
    .from("technicians")
    .update({ id_card_path: uploadRes.filePath })
    .eq("id", tech.id)
    .eq("user_id", user.id);

  if (updateError) {
    await deleteUnreferencedStorageObject(
      supabase,
      "id-cards",
      uploadRes.filePath,
      `${user.id}/`
    );
    console.error("[dashboard/actions] ID reupload failed:", updateError.message);
    return { error: "تعذر تحديث صورة البطاقة حالياً، يرجى المحاولة مرة أخرى." };
  }

  if (tech.id_card_path && tech.id_card_path !== uploadRes.filePath) {
    await deleteUnreferencedStorageObject(
      supabase,
      "id-cards",
      tech.id_card_path,
      `${user.id}/`
    );
  }

  revalidatePath("/dashboard");
  return { success: "تم رفع صورة البطاقة الجديدة وإرسالها للمراجعة بنجاح." };
}

export async function submitRenewalRequestAction(
  _prevState: RenewalRequestActionState,
  formData: FormData
): Promise<RenewalRequestActionState> {
  const session = await ensureVerifiedTechSession();
  if (!session.ok) return { error: session.error };
  const { supabase, user } = session;

  const { data: tech, error: techError } = await supabase
    .from("technicians")
    .select("id, user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (techError || !tech) {
    return { error: "تعذر العثور على ملف الصنايعي." };
  }

  const planCode = String(formData.get("planCode") || "").trim();
  const note = String(formData.get("note") || "").trim();
  const receiptEntry = formData.get("receipt");

  const fieldErrors: RenewalRequestActionState["fieldErrors"] = {};

  if (!planCode) {
    fieldErrors.planCode = "يرجى اختيار باقة التجديد.";
  }

  if (note.length > 300) {
    fieldErrors.note = "الملاحظة يجب ألا تتجاوز 300 حرف.";
  }

  const receiptFile = receiptEntry instanceof File ? receiptEntry : null;
  if (!receiptFile || receiptFile.size <= 0) {
    fieldErrors.receipt = "يرجى إرفاق صورة إيصال التحويل.";
  } else if (receiptFile.size > RECEIPTS_BUCKET_LIMIT_BYTES) {
    fieldErrors.receipt =
      "حجم صورة الإيصال يتجاوز الحد المسموح (750 كيلوبايت).";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const validReceipt = receiptFile!;
  const header = new Uint8Array(await validReceipt.slice(0, 16).arrayBuffer());
  const mime = detectImageMimeFromBytes(header);
  if (!mime) {
    return {
      fieldErrors: {
        receipt:
          "صيغة الإيصال غير مدعومة (أو HEIC). يرجى اختيار صورة JPG أو PNG أو WebP.",
      },
    };
  }

  const [{ data: activePlan }, { data: existingPending }] = await Promise.all([
    supabase
      .from("subscription_plans")
      .select("code, name_ar, duration_days, price_egp")
      .eq("code", planCode)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("subscription_requests")
      .select("id")
      .eq("technician_id", tech.id)
      .eq("status", "pending")
      .maybeSingle(),
  ]);

  if (!activePlan) {
    return {
      fieldErrors: { planCode: "الباقة المختارة غير متاحة حالياً." },
    };
  }

  if (existingPending) {
    return { error: "يوجد طلب تجديد قيد المراجعة بالفعل." };
  }

  const ext = MIME_TO_EXT[mime];
  const uploadPath = `${user.id}/receipt-${crypto.randomUUID()}.${ext}`;
  const uploadRes = await uploadValidatedStorageImage({
    client: supabase,
    bucket: "receipts",
    path: uploadPath,
    file: validReceipt,
    maxBytes: RECEIPTS_BUCKET_LIMIT_BYTES,
  });

  if (!uploadRes.ok) {
    return { fieldErrors: { receipt: uploadRes.error } };
  }

  const { error: insertError } = await supabase
    .from("subscription_requests")
    .insert({
      technician_id: tech.id,
      user_id: user.id,
      plan_code: activePlan.code,
      receipt_path: uploadRes.filePath,
      note: note || null,
    });

  if (insertError) {
    await deleteUnreferencedStorageObject(
      supabase,
      "receipts",
      uploadRes.filePath,
      `${user.id}/`
    );

    if (insertError.code === "23505") {
      return { error: "يوجد طلب تجديد قيد المراجعة بالفعل." };
    }

    console.error("[dashboard/actions] Renewal insert error:", insertError.message);
    return { error: "تعذر إرسال طلب التجديد حالياً، يرجى المحاولة مرة أخرى." };
  }

  revalidatePath("/dashboard");
  return {
    success: "تم إرسال إيصال الدفع بنجاح وهو قيد المراجعة من الإدارة الآن.",
  };
}
