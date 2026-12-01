type ClassValue =
  | string
  | number
  | boolean
  | undefined
  | null
  | { [key: string]: unknown }
  | ClassValue[];

/**
 * دمج أسماء الـ CSS classes بشكل نظيف وتصفية القيم الفارغة
 */
export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];

  for (const input of inputs) {
    if (!input) continue;

    if (typeof input === "string" || typeof input === "number") {
      classes.push(String(input));
    } else if (Array.isArray(input)) {
      const inner = cn(...input);
      if (inner) classes.push(inner);
    } else if (typeof input === "object") {
      for (const [key, value] of Object.entries(input)) {
        if (value) {
          classes.push(key);
        }
      }
    }
  }

  return classes.join(" ");
}

const ARABIC_INDIC_DIGITS = /[٠-٩]/g;
const EASTERN_ARABIC_DIGITS = /[۰-۹]/g;

/**
 * تحويل الأرقام العربية والهندية إلى أرقام إنجليزية قياسية
 */
export function normalizeArabicDigits(value: string): string {
  if (!value) return "";
  return value
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(EASTERN_ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function extractPhoneDigits(raw: string): string {
  return normalizeArabicDigits(raw).replace(/\D/g, "");
}

/**
 * تنسيق رقم الهاتف المصري لبناء رابط واتساب مباشر (https://wa.me/201xxxxxxxxx)
 */
export function formatEgyptianWhatsAppUrl(
  phone: string,
  message?: string
): string {
  const normalized = normalizeArabicDigits(phone || "").trim();
  if (!normalized) return "";

  let digits = normalized.replace(/\D/g, "");
  if (!digits) return "";

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  let egyptNumber = digits;
  if (/^201[0125]\d{8}$/.test(digits)) {
    egyptNumber = digits;
  } else if (/^01[0125]\d{8}$/.test(digits)) {
    egyptNumber = `20${digits.slice(1)}`;
  } else if (/^1[0125]\d{8}$/.test(digits)) {
    egyptNumber = `20${digits}`;
  } else if (digits.startsWith("0")) {
    egyptNumber = `20${digits.replace(/^0+/, "")}`;
  }

  if (!egyptNumber) return "";

  const baseUrl = `https://wa.me/${egyptNumber}`;
  const trimmedMessage = message?.trim();
  if (trimmedMessage) {
    return `${baseUrl}?text=${encodeURIComponent(trimmedMessage)}`;
  }
  return baseUrl;
}

/**
 * تنسيق رقم الهاتف للعرض البصري (dir="ltr" tabular-nums)
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return "";
  const digits = extractPhoneDigits(phone);
  if (digits.length === 11 && digits.startsWith("0")) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 12 && digits.startsWith("20")) {
    const local = `0${digits.slice(2)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return phone;
}

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * التحقق من صحة صيغة UUID القياسية
 */
export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

/**
 * ربط المهنة بمتغير اللون الخاص بها (--cat-1 إلى --cat-12)
 */
export function getCategoryColorVar(sortOrder: number = 0): string {
  const index = (Math.abs(sortOrder) % 12) + 1;
  return `--cat-${index}`;
}

/**
 * تطهير رقم الهاتف المحمول المصري بصيغة محلية موحدة (01xxxxxxxxx)
 */
export function sanitizePhoneNumber(input: string): string {
  let cleaned = normalizeArabicDigits((input || "").trim()).replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+20")) {
    cleaned = "0" + cleaned.slice(3);
  } else if (cleaned.startsWith("0020")) {
    cleaned = "0" + cleaned.slice(4);
  } else if (cleaned.startsWith("20") && cleaned.length === 12) {
    cleaned = "0" + cleaned.slice(2);
  } else if (
    !cleaned.startsWith("0") &&
    cleaned.length === 10 &&
    /^(10|11|12|15)/.test(cleaned)
  ) {
    cleaned = "0" + cleaned;
  }
  return cleaned;
}

/**
 * تطهير رقم الواتساب الموحد بصيغة دولية صالحة لروابط wa.me (201xxxxxxxxx)
 */
export function sanitizeWhatsappNumber(input: string): string {
  let cleaned = normalizeArabicDigits((input || "").trim()).replace(/[^\d]/g, "");
  if (cleaned.startsWith("0020")) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith("01") && cleaned.length === 11) {
    cleaned = "20" + cleaned.slice(1);
  } else if (cleaned.startsWith("1") && cleaned.length === 10) {
    cleaned = "20" + cleaned;
  }
  return cleaned;
}

/**
 * التحقق الصارم وإرجاع رقم الموبايل المصري بصيغة 01[0125]xxxxxxxx أو null
 */
export function sanitizeEgyptianPhone(input: string): string | null {
  const cleaned = sanitizePhoneNumber(input);
  return /^01[0125][0-9]{8}$/.test(cleaned) ? cleaned : null;
}

/**
 * التحقق الصارم وإرجاع رقم الواتساب المصري بصيغة 201[0125]xxxxxxxx أو null
 */
export function sanitizeEgyptianWhatsapp(input: string): string | null {
  const cleaned = sanitizeWhatsappNumber(input);
  return /^201[0125][0-9]{8}$/.test(cleaned) ? cleaned : null;
}

const ARABIC_FULL_DATE_FORMATTER = new Intl.DateTimeFormat("ar-EG", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "long",
  day: "numeric",
  numberingSystem: "latn",
});

/**
 * تنسيق التاريخ الكامل بالعربية (يوم وشهر وسنة) بتوقيت القاهرة
 */
export function formatArabicFullDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "";
    return ARABIC_FULL_DATE_FORMATTER.format(date);
  } catch {
    return "";
  }
}

const METRIC_NUMBER_FMT = new Intl.NumberFormat("en-US", {
  numberingSystem: "latn",
});

/**
 * تنسيق الأرقام الإنجليزية مع الفواصل عند الحاجة
 */
export function formatMetricNumber(value: number): string {
  return METRIC_NUMBER_FMT.format(value);
}

/**
 * نسخ نص إلى الحافظة مع بديل آمن للمتصفحات المقيدة داخل التطبيقات
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  try {
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // المتابعة لطريقة النسخ البديلة إذا حظر WebView واجهة Clipboard
  }

  let textarea: HTMLTextAreaElement | null = null;
  try {
    textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);

    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);

    return Boolean(document.execCommand("copy"));
  } catch {
    return false;
  } finally {
    if (textarea && textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
}
