"use server";

import { headers } from "next/headers";
import { createPublicClient } from "@/lib/supabase/public";
import type { ContactFormInput, ContactSubmitResult } from "./types";
import { validateContactInput } from "./validation";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const contactRateLimitStore = new Map<string, RateLimitEntry>();

/**
 * التحقق من حد الإرسال المسموح (5 رسائل كل 10 دقائق لكل IP) مع تنظيف السجلات المنتهية
 */
function isContactRateLimited(clientIp: string): boolean {
  const now = Date.now();

  if (contactRateLimitStore.size > 500) {
    for (const [ip, entry] of contactRateLimitStore.entries()) {
      if (now >= entry.resetAt) {
        contactRateLimitStore.delete(ip);
      }
    }
  }

  const existing = contactRateLimitStore.get(clientIp);
  if (!existing || now >= existing.resetAt) {
    contactRateLimitStore.set(clientIp, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  existing.count += 1;
  return false;
}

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

  try {
    const headersList = await headers();
    const forwardedFor = headersList.get("x-forwarded-for");
    const realIp = headersList.get("x-real-ip");
    const clientIp =
      forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "unknown";

    if (isContactRateLimited(clientIp)) {
      return {
        success: false,
        error:
          "لقد تجاوزت الحد المسموح من الرسائل حالياً. يرجى الانتظار 10 دقائق قبل المحاولة مرة أخرى أو التواصل عبر الهاتف أو واتساب.",
      };
    }

    const supabase = createPublicClient();

    // إدراج فقط بدون .select() لأن سياسة anon تسمح بالإدراج فقط
    const { error } = await supabase.from("contact_messages").insert({
      sender_name: data.senderName,
      phone: data.phone,
      subject: data.subject,
      message: data.message,
    });

    if (error) {
      return {
        success: false,
        error:
          "تعذر إرسال الرسالة حالياً. يرجى المحاولة مرة أخرى أو التواصل عبر الهاتف أو واتساب.",
      };
    }

    return { success: true };
  } catch {
    return {
      success: false,
      error:
        "حدث خطأ غير متوقع أثناء إرسال الرسالة. يرجى المحاولة مرة أخرى.",
    };
  }
}
