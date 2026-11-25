import { headers } from "next/headers";
import { getSiteUrl } from "@/lib/constants";

export async function resolveOrigin(): Promise<string> {
  const siteUrl = getSiteUrl();
  if (process.env.NODE_ENV === "production") {
    return siteUrl;
  }

  try {
    const h = await headers();
    const rawHost = (h.get("x-forwarded-host") || h.get("host") || "").trim();
    const rawProto = (h.get("x-forwarded-proto") || "http").trim().toLowerCase();
    const proto = rawProto === "https" ? "https" : "http";

    if (rawHost) {
      const configuredHost = new URL(siteUrl).host;
      const isLocalDevHost = /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(rawHost);
      if (rawHost === configuredHost || isLocalDevHost) {
        return `${proto}://${rawHost}`;
      }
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
  return "حدث خطأ غير متوقع أثناء المصادقة. يرجى المحاولة مرة أخرى.";
}
