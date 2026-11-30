import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  getSiteUrl,
  isConfiguredProductionSiteUrl,
} from "@/lib/constants";

const AUTH_GUEST_PATHS = ["/login", "/forgot-password"];
const CONTROL_CHAR_REGEX = /[\x00-\x1f\x7f]/;
const LOCAL_DUMMY_ORIGIN = "https://local.invalid";

function isAuthGuestPath(pathname: string): boolean {
  return AUTH_GUEST_PATHS.some(
    (guestPath) =>
      pathname === guestPath || pathname.startsWith(`${guestPath}/`)
  );
}

function parseSafeRelativeUrl(next?: string | null): URL | null {
  if (!next || typeof next !== "string") return null;
  const trimmed = next.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    CONTROL_CHAR_REGEX.test(trimmed)
  ) {
    return null;
  }

  try {
    const parsed = new URL(trimmed, LOCAL_DUMMY_ORIGIN);
    if (
      parsed.origin !== LOCAL_DUMMY_ORIGIN ||
      parsed.pathname.startsWith("//") ||
      CONTROL_CHAR_REGEX.test(parsed.pathname)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * التحقق من أمان مسار إعادة التوجيه الداخلي لمنع Open Redirect
 */
export function getSafeNextPath(next?: string | null): string {
  const parsed = parseSafeRelativeUrl(next);
  if (!parsed) return "/dashboard";
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/**
 * تحديد مسار التوجيه الآمن بعد المصادقة مع منع العودة إلى /login أو /forgot-password
 */
export function resolveSafePostAuthPath(
  next?: string | null,
  fallback = "/dashboard"
): string {
  const parsed = parseSafeRelativeUrl(next);
  if (!parsed) return fallback;
  if (isAuthGuestPath(parsed.pathname)) {
    return fallback;
  }
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/**
 * تحديد الأصل الآمن (Origin) لروابط المصادقة وإعادة التوجيه
 */
export async function resolveSafeOrigin(request?: Request): Promise<string> {
  const siteUrl = getSiteUrl();
  if (process.env.NODE_ENV === "production") {
    if (!isConfiguredProductionSiteUrl()) {
      throw new Error("NEXT_PUBLIC_SITE_URL must be configured in production.");
    }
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
      // متابعة للتحقق من الهيدرز في التطوير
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

/**
 * ترجمة أخطاء المصادقة مع رصد أعطال البريد (SMTP / Rate Limit) لاقتراح Google Sign-In
 */
export function mapAuthErrorMessage(message: string): {
  text: string;
  isSmtpError: boolean;
} {
  const lower = (message || "").toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return {
      text: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      isSmtpError: false,
    };
  }
  if (lower.includes("email not confirmed")) {
    return {
      text: "يرجى تأكيد بريدك الإلكتروني أولاً من الرابط المرسل إليك.",
      isSmtpError: false,
    };
  }
  if (lower.includes("user already registered")) {
    return {
      text: "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول مباشرة.",
      isSmtpError: false,
    };
  }
  if (lower.includes("password should be at least")) {
    return {
      text: "كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.",
      isSmtpError: false,
    };
  }
  if (
    lower.includes("captcha") ||
    lower.includes("turnstile") ||
    lower.includes("bot")
  ) {
    return {
      text: "تعذر التحقق الأمني، يرجى إعادة المحاولة أو المتابعة بحساب جوجل.",
      isSmtpError: true,
    };
  }
  if (
    lower.includes("error sending") ||
    lower.includes("smtp") ||
    lower.includes("unexpected_failure") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("over_email_send_rate_limit")
  ) {
    return {
      text: "تعذر إرسال رسالة البريد الإلكتروني حالياً بسبب ضغط الخدمة. يمكنك المتابعة فوراً بحساب Google أو المحاولة بعد دقيقة.",
      isSmtpError: true,
    };
  }

  return {
    text: "حدث خطأ غير متوقع أثناء المصادقة. يرجى المحاولة مرة أخرى.",
    isSmtpError: false,
  };
}

/**
 * إنشاء استجابة إعادة توجيه مع منع التخزين المؤقت (no-store) لمسارات المصادقة
 */
export function redirectNoStore(url: string): NextResponse {
  const response = NextResponse.redirect(url);
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}
