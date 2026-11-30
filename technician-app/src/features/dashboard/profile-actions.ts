"use server";

import { revalidatePath } from "next/cache";
import { requireVerifiedTechActionSession } from "@/features/auth";
import { buildTechnicianCacheTags, extractRelationSlug } from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import {
  AVATARS_BUCKET_LIMIT_BYTES,
  deleteUnreferencedStorageObject,
  uploadGeneratedImageWithPrefix,
} from "@/lib/storage";
import {
  isValidUuid,
  sanitizeEgyptianPhone,
  sanitizeEgyptianWhatsapp,
} from "@/lib/utils";
import type { ProfileUpdateActionState } from "./types";

const TECH_PROFILE_ACTION_SELECT =
  "id, user_id, verification_status, is_active, subscription_ends_at, avatar_url, category_id, area_id, categories(slug, is_active), areas(is_active)";

function extractIsActive(relation: unknown): boolean {
  if (!relation || typeof relation !== "object") return false;
  if (Array.isArray(relation)) {
    return extractIsActive(relation[0]);
  }
  return Boolean((relation as { is_active?: unknown }).is_active);
}

export async function updateProfileAction(
  _prevState: ProfileUpdateActionState,
  formData: FormData
): Promise<ProfileUpdateActionState> {
  const session = await requireVerifiedTechActionSession();
  if (!session.ok) return { error: session.error };
  const { supabase, user } = session;

  const { data: tech, error: fetchError } = await supabase
    .from("technicians")
    .select(TECH_PROFILE_ACTION_SELECT)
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

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const { data: areaRow, error: areaError } = await supabase
    .from("areas")
    .select("id, is_active")
    .eq("id", areaId)
    .eq("is_active", true)
    .maybeSingle();

  if (areaError) {
    console.error("[dashboard/profile-actions] Area lookup error:", areaError.message);
    return { error: "تعذر التحقق من البيانات حالياً، يرجى المحاولة مرة أخرى." };
  }

  if (!areaRow) {
    return { fieldErrors: { areaId: "المنطقة المختارة غير متاحة حالياً." } };
  }

  if (!isApproved) {
    const { data: catRow, error: catError } = await supabase
      .from("categories")
      .select("id")
      .eq("id", categoryId)
      .eq("is_active", true)
      .maybeSingle();
    if (catError) {
      console.error("[dashboard/profile-actions] Category lookup error:", catError.message);
      return { error: "تعذر التحقق من البيانات حالياً، يرجى المحاولة مرة أخرى." };
    }
    if (!catRow) {
      return { fieldErrors: { categoryId: "المهنة المختارة غير متاحة حالياً." } };
    }
  }

  const avatarFile =
    avatarEntry instanceof File && avatarEntry.size > 0 ? avatarEntry : null;

  let uploadedAvatarPath: string | null = null;
  if (avatarFile) {
    const uploadRes = await uploadGeneratedImageWithPrefix({
      client: supabase,
      bucket: "avatars",
      userId: user.id,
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
    console.error("[dashboard/profile-actions] Profile update error:", updateError.message);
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
  const isNowVisible =
    isApproved &&
    tech.is_active &&
    isSubscriptionActive &&
    wasCategoryActive &&
    areaRow.is_active;

  if (wasVisible || isNowVisible) {
    const categorySlug = extractRelationSlug(tech.categories);
    await revalidateClientTags(
      buildTechnicianCacheTags(tech.id, categorySlug, {
        includeListings: true,
        includeCategoriesTaxonomy: wasVisible !== isNowVisible,
      })
    );
  }

  revalidatePath("/dashboard");
  return { success: "تم حفظ تعديلات بياناتك بنجاح." };
}
