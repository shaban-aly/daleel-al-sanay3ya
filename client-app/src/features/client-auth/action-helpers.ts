import { headers } from "next/headers";
import { getSiteUrl } from "@/lib/constants";

/**
 * تحديد الأصل الآمن (Origin) لروابط المصادقة وإعادة التوجيه:
 * في الإنتاج يُستخدم NEXT_PUBLIC_SITE_URL حصراً دون الوثوق بالهيدرز أو أصل الطلب،
 * وفي التطوير المحلي يُسمح فقط بـ localhost/127.0.0.1 أو المضيف المُعرّف.
 */
export async function resolveSafeOrigin(request?: Request): Promise<string> {
  const siteUrl = getSiteUrl();
  if (process.env.NODE_ENV === "production") {
    return siteUrl;
  }

  const configuredHost = new URL(siteUrl).host;
  const isAllowedDevHost = (host: string) =>
    host === configuredHost ||
    /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host);

  if (request) {
    try {
      const parsed = new URL(request.url);
      if (isAllowedDevHost(parsed.host)) {
        return parsed.origin;
      }
    } catch {
      // المتابعة للتحقق من الهيدرز في التطوير
    }
  }

  try {
    const h = await headers();
    const rawHost = (h.get("x-forwarded-host") || h.get("host") || "").trim();
    const rawProto = (h.get("x-forwarded-proto") || "http")
      .trim()
      .toLowerCase();
    const proto = rawProto === "https" ? "https" : "http";

    if (rawHost && isAllowedDevHost(rawHost)) {
      return `${proto}://${rawHost}`;
    }
  } catch {
    // استخدام رابط الموقع الافتراضي
  }

  return siteUrl;
}

export function mapAuthErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  }
  if (lower.includes("email not confirmed")) {
    return "يرجى تأكيد بريدك الإلكتروني أولاً من الرابط المرسل إليك.";
  }
  if (lower.includes("user already registered")) {
    return "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول مباشرة.";
  }
  if (lower.includes("password should be at least")) {
    return "كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "تم إرسال عدة محاولات في وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.";
  }
  if (lower.includes("captcha") || lower.includes("turnstile")) {
    return "تعذر التحقق الأمني، يرجى إعادة المحاولة أو المتابعة بحساب Google.";
  }
  return "حدث خطأ غير متوقع أثناء المصادقة. يرجى المحاولة مرة أخرى.";
}
