"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getTechnicianRowSummary,
  requireVerifiedTechActionSession,
} from "@/features/auth";
import {
  AVATARS_BUCKET_LIMIT_BYTES,
  deleteUnreferencedStorageObject,
  ID_CARDS_BUCKET_LIMIT_BYTES,
  uploadGeneratedImageWithPrefix,
} from "@/lib/storage";
import {
  isValidUuid,
  sanitizeEgyptianPhone,
  sanitizeEgyptianWhatsapp,
} from "@/lib/utils";
import type { OnboardingActionState } from "./types";

export async function submitOnboardingAction(
  _prevState: OnboardingActionState,
  formData: FormData
): Promise<OnboardingActionState> {
  const session = await requireVerifiedTechActionSession();
  if (!session.ok) return { error: session.error };
  const { supabase, user } = session;

  const existingSummary = await getTechnicianRowSummary(supabase, user.id);
  if (existingSummary.error) {
    return { error: "تعذر التحقق من بيانات الحساب حالياً، يرجى المحاولة مجدداً." };
  }
  if (existingSummary.technician) {
    redirect("/dashboard");
  }

  const fullName = String(formData.get("fullName") || "").trim();
  const categoryId = String(formData.get("categoryId") || "").trim();
  const areaId = String(formData.get("areaId") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();
  const sameAsPhone = formData.get("sameAsPhone") === "on";
  const rawWhatsapp = String(formData.get("whatsapp") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  const avatarEntry = formData.get("avatar");
  const avatarFile =
    avatarEntry instanceof File && avatarEntry.size > 0 ? avatarEntry : null;
  const idCardEntry = formData.get("idCard");

  const fieldErrors: OnboardingActionState["fieldErrors"] = {};

  if (fullName.length < 3 || fullName.length > 100) {
    fieldErrors.fullName = "يرجى إدخال الاسم الكامل (من 3 إلى 100 حرف).";
  }

  if (!isValidUuid(categoryId)) {
    fieldErrors.categoryId = "يرجى اختيار المهنة من القائمة.";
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

  const idCardFile = idCardEntry instanceof File ? idCardEntry : null;
  if (!idCardFile || idCardFile.size <= 0) {
    fieldErrors.idCard = "صورة وجه البطاقة الشخصية مطلوبة لتوثيق الحساب.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const [catCheck, areaCheck] = await Promise.all([
    supabase
      .from("categories")
      .select("id")
      .eq("id", categoryId)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("areas")
      .select("id")
      .eq("id", areaId)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  if (catCheck.error || !catCheck.data) {
    return {
      fieldErrors: { categoryId: "المهنة المختارة غير متاحة حالياً." },
    };
  }
  if (areaCheck.error || !areaCheck.data) {
    return {
      fieldErrors: { areaId: "المنطقة المختارة غير متاحة حالياً." },
    };
  }

  const uploadResult = await uploadGeneratedImageWithPrefix({
    client: supabase,
    bucket: "id-cards",
    userId: user.id,
    filePrefix: "id-card",
    file: idCardFile!,
    maxBytes: ID_CARDS_BUCKET_LIMIT_BYTES,
  });

  if (!uploadResult.ok) {
    return {
      fieldErrors: { idCard: uploadResult.error },
    };
  }

  let uploadedAvatarPath: string | null = null;
  if (avatarFile) {
    const avatarResult = await uploadGeneratedImageWithPrefix({
      client: supabase,
      bucket: "avatars",
      userId: user.id,
      filePrefix: "avatar",
      file: avatarFile,
      maxBytes: AVATARS_BUCKET_LIMIT_BYTES,
      cacheControl: "31536000",
    });

    if (!avatarResult.ok) {
      await deleteUnreferencedStorageObject(
        supabase,
        "id-cards",
        uploadResult.filePath,
        `${user.id}/`
      );
      return {
        fieldErrors: { avatar: avatarResult.error },
      };
    }

    uploadedAvatarPath = avatarResult.filePath;
  }

  const { error: insertError } = await supabase.from("technicians").insert({
    user_id: user.id,
    full_name: fullName,
    category_id: categoryId,
    area_id: areaId,
    phone: normalizedPhone!,
    whatsapp: normalizedWhatsapp!,
    bio: bio || null,
    avatar_url: uploadedAvatarPath,
    id_card_path: uploadResult.filePath,
    verification_status: "pending",
    rejection_reason: null,
    subscription_ends_at: null,
    is_active: true,
    is_verified: false,
    last_expiry_reminder_at: null,
    avg_rating: 0,
    reviews_count: 0,
  });

  if (insertError) {
    await Promise.all([
      deleteUnreferencedStorageObject(
        supabase,
        "id-cards",
        uploadResult.filePath,
        `${user.id}/`
      ),
      uploadedAvatarPath
        ? deleteUnreferencedStorageObject(
            supabase,
            "avatars",
            uploadedAvatarPath,
            `${user.id}/`
          )
        : Promise.resolve(false),
    ]);

    if (insertError.code === "23505") {
      redirect("/dashboard");
    }

    console.error("[onboarding/actions] Insert failed:", insertError.message);
    return {
      error: "تعذر حفظ بياناتك حالياً. يرجى مراجعة الحقول والمحاولة مرة أخرى.",
    };
  }

  revalidatePath("/onboarding");
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
