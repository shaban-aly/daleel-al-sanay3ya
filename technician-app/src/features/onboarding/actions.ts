"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  deleteUnreferencedStorageObject,
  detectImageMimeFromBytes,
  ID_CARDS_BUCKET_LIMIT_BYTES,
  uploadValidatedStorageImage,
} from "@/lib/storage";
import {
  isValidUuid,
  sanitizeEgyptianPhone,
  sanitizeEgyptianWhatsapp,
} from "@/lib/utils";
import {
  getTechnicianRowSummary,
  isTechnicianEmailVerified,
  verifyTechnicianExclusiveRole,
} from "@/features/auth";
import type { OnboardingActionState } from "./types";

const MIME_TO_EXT: Record<"image/jpeg" | "image/png" | "image/webp", string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function submitOnboardingAction(
  _prevState: OnboardingActionState,
  formData: FormData
): Promise<OnboardingActionState> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "انتهت جلستك الحالية، يرجى تسجيل الدخول مرة أخرى." };
  }

  const emailVerified = await isTechnicianEmailVerified(
    supabase,
    user.email_confirmed_at
  );
  if (!emailVerified) {
    return { error: "يرجى تأكيد بريدك الإلكتروني أولاً قبل إكمال البيانات." };
  }

  const roleCheck = await verifyTechnicianExclusiveRole(supabase);
  if (!roleCheck.allowed) {
    return {
      error: "هذا الحساب غير مصرح له بالتسجيل في بوابة الصنايعية.",
    };
  }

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
  } else if (idCardFile.size > ID_CARDS_BUCKET_LIMIT_BYTES) {
    fieldErrors.idCard =
      "حجم صورة البطاقة يتجاوز الحد المسموح (500 كيلوبايت). يرجى ضغطها أو اختيار صورة أخرى.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const validFile = idCardFile!;
  const headerBytes = new Uint8Array(await validFile.slice(0, 16).arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(headerBytes);
  if (!detectedMime) {
    return {
      fieldErrors: {
        idCard:
          "صيغة صورة البطاقة غير مدعومة (أو HEIC). يرجى اختيار صورة JPG أو PNG أو WebP.",
      },
    };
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

  const ext = MIME_TO_EXT[detectedMime];
  const uploadPath = `${user.id}/id-card-${crypto.randomUUID()}.${ext}`;

  const uploadResult = await uploadValidatedStorageImage({
    client: supabase,
    bucket: "id-cards",
    path: uploadPath,
    file: validFile,
    maxBytes: ID_CARDS_BUCKET_LIMIT_BYTES,
  });

  if (!uploadResult.ok) {
    return {
      fieldErrors: { idCard: uploadResult.error },
    };
  }

  const { error: insertError } = await supabase.from("technicians").insert({
    user_id: user.id,
    full_name: fullName,
    category_id: categoryId,
    area_id: areaId,
    phone: normalizedPhone!,
    whatsapp: normalizedWhatsapp!,
    bio: bio || null,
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
    await deleteUnreferencedStorageObject(
      supabase,
      "id-cards",
      uploadResult.filePath,
      `${user.id}/`
    );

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
