"use server";

import { createPublicClient } from "@/lib/supabase/public";
import { verifyTurnstileToken } from "@/lib/turnstile";
import type {
  ServiceRequestFormInput,
  ServiceRequestSubmitResult,
} from "./types";
import { validateServiceRequestInput } from "./validation";

interface SubmitServiceRequestRpcResponse {
  id?: string;
  reference_code?: string;
}

export async function submitServiceRequestAction(
  input: ServiceRequestFormInput
): Promise<ServiceRequestSubmitResult> {
  // فحص حقل الفخ (Honeypot) لصد الإرسال الآلي بصمت
  if (input.website && input.website.trim().length > 0) {
    return {
      success: true,
      referenceCode: "REQ-000000",
    };
  }

  const { data, fieldErrors, isValid } = validateServiceRequestInput(input);

  if (!isValid) {
    return {
      success: false,
      error: "يرجى مراجعة البيانات المدخلة وتصحيح الحقول المطلوبة.",
      fieldErrors,
    };
  }

  const verifyResult = await verifyTurnstileToken(input.captchaToken);
  if (!verifyResult.ok) {
    return { success: false, error: verifyResult.error };
  }

  try {
    const supabase = createPublicClient();

    const { data: rpcData, error } = await supabase.rpc(
      "submit_service_request",
      {
        p_client_name: data.clientName,
        p_client_phone: data.clientPhone,
        p_category_id: data.categoryId,
        p_custom_category: data.customCategory,
        p_area_id: data.areaId,
        p_preferred_time: data.preferredTime,
        p_description: data.description,
      }
    );

    if (error) {
      const msg = error.message || "";

      if (msg.includes("Rate limit exceeded")) {
        return {
          success: false,
          error:
            "تم استلام عدة طلبات من نفس الرقم مؤخراً. يرجى الانتظار 10 دقائق قبل إرسال طلب جديد، أو التواصل معنا مباشرة عبر واتساب أو الهاتف.",
        };
      }

      if (msg.includes("Invalid or inactive")) {
        return {
          success: false,
          error:
            "التخصص أو المنطقة المختارة غير متاحة حالياً. يرجى تحديث الصفحة والمحاولة مرة أخرى.",
        };
      }

      console.error("Failed to submit service request:", error);
      return {
        success: false,
        error:
          "تعذر تسجيل طلبك حالياً. يرجى المحاولة مرة أخرى أو التواصل مباشرة عبر واتساب أو الهاتف.",
      };
    }

    const parsed = (
      typeof rpcData === "string" ? JSON.parse(rpcData) : rpcData
    ) as SubmitServiceRequestRpcResponse | null;

    const referenceCode = parsed?.reference_code?.trim() || "REQ-NEW";

    return {
      success: true,
      referenceCode,
    };
  } catch (err) {
    console.error("Unexpected error in submitServiceRequestAction:", err);
    return {
      success: false,
      error:
        "حدث خطأ غير متوقع أثناء إرسال الطلب. يرجى المحاولة مرة أخرى أو التواصل عبر واتساب.",
    };
  }
}
