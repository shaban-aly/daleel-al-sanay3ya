"use server";

import { createPublicClient } from "@/lib/supabase/public";
import { verifyTurnstileToken } from "@/lib/turnstile";
import type { ContactFormInput, ContactSubmitResult } from "./types";
import { validateContactInput } from "./validation";

export async function submitContactMessageAction(
  input: ContactFormInput
): Promise<ContactSubmitResult> {
  // فحص حقل الفخ (Honeypot) لصد الإرسال الآلي بصمت
  if (input.website && input.website.trim().length > 0) {
    return { success: true };
  }

  const { data, fieldErrors, isValid } = validateContactInput(input);

  if (!isValid) {
    return {
      success: false,
      error: "يرجى مراجعة البيانات المدخلة وتصحيح الأخطاء الظاهرة.",
      fieldErrors,
    };
  }

  const verifyResult = await verifyTurnstileToken(input.captchaToken);
  if (!verifyResult.ok) {
    return { success: false, error: verifyResult.error };
  }

  try {
    const supabase = createPublicClient();

    // إدراج فقط بدون .select() لأن سياسة anon تسمح بالإدراج فقط
    const { error } = await supabase.from("contact_messages").insert({
      sender_name: data.senderName,
      phone: data.phone,
      subject: data.subject,
      message: data.message,
    });

    if (error) {
      if (error.message.includes("Rate limit exceeded")) {
        return {
          success: false,
          error:
            "لقد تجاوزت الحد المسموح من الرسائل حالياً. يرجى الانتظار 10 دقائق قبل المحاولة مرة أخرى أو التواصل عبر الهاتف أو واتساب.",
        };
      }

      console.error("Failed to insert contact message:", error);
      return {
        success: false,
        error:
          "تعذر إرسال الرسالة حالياً. يرجى المحاولة مرة أخرى أو التواصل عبر الهاتف أو واتساب.",
      };
    }

    return { success: true };
  } catch (err) {
    console.error("Unexpected error in submitContactMessageAction:", err);
    return {
      success: false,
      error:
        "حدث خطأ غير متوقع أثناء إرسال الرسالة. يرجى المحاولة مرة أخرى.",
    };
  }
}
