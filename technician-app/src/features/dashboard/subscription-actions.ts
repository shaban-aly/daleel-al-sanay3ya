"use server";

import { revalidatePath } from "next/cache";
import { requireVerifiedTechActionSession } from "@/features/auth";
import {
  deleteUnreferencedStorageObject,
  RECEIPTS_BUCKET_LIMIT_BYTES,
  uploadGeneratedImageWithPrefix,
} from "@/lib/storage";
import type { RenewalRequestActionState } from "./types";

export async function submitRenewalRequestAction(
  _prevState: RenewalRequestActionState,
  formData: FormData
): Promise<RenewalRequestActionState> {
  const session = await requireVerifiedTechActionSession();
  if (!session.ok) return { error: session.error };
  const { supabase, user } = session;

  const { data: tech, error: techError } = await supabase
    .from("technicians")
    .select("id, user_id, verification_status, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (techError || !tech) {
    return { error: "تعذر العثور على ملف الصنايعي." };
  }

  if (tech.verification_status !== "approved") {
    return {
      error: "لا يمكن إرسال طلب تجديد إلا بعد اعتماد صورة البطاقة وتفعيل الحساب.",
    };
  }

  if (!tech.is_active) {
    return {
      error:
        "حسابك موقوف مؤقتاً من الإدارة ولا يمكن إرسال طلب تجديد حالياً. تواصل مع واتساب الإدارة.",
    };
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
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const [
    { data: activePlan, error: planError },
    { data: existingPending, error: pendingError },
  ] = await Promise.all([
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

  if (planError || pendingError) {
    console.error("[dashboard/subscription-actions] Renewal precheck error:", {
      planError: planError?.message,
      pendingError: pendingError?.message,
    });
    return { error: "تعذر التحقق من بيانات الباقة حالياً، يرجى المحاولة مرة أخرى." };
  }

  if (!activePlan) {
    return {
      fieldErrors: { planCode: "الباقة المختارة غير متاحة حالياً." },
    };
  }

  if (existingPending) {
    return { error: "يوجد طلب تجديد قيد المراجعة بالفعل." };
  }

  const uploadRes = await uploadGeneratedImageWithPrefix({
    client: supabase,
    bucket: "receipts",
    userId: user.id,
    filePrefix: "receipt",
    file: receiptFile!,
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

    console.error(
      "[dashboard/subscription-actions] Renewal insert error:",
      insertError.message
    );
    return { error: "تعذر إرسال طلب التجديد حالياً، يرجى المحاولة مرة أخرى." };
  }

  revalidatePath("/dashboard");
  return {
    success: "تم إرسال إيصال الدفع بنجاح وهو قيد المراجعة من الإدارة الآن.",
  };
}
