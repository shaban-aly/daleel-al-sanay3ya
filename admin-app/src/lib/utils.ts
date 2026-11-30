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
export function normalizeDigits(value: string): string {
  return value
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(EASTERN_ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * تنسيق رقم الهاتف لبناء رابط اتصال مباشر (tel:)
 */
export function formatTelUrl(phone: string): string {
  const normalized = normalizeDigits(phone || "").trim();
  if (!normalized) return "";

  const hasLeadingPlus = normalized.startsWith("+");
  const digits = normalized.replace(/\D/g, "");
  if (!digits) return "";

  if (hasLeadingPlus) {
    return `tel:+${digits}`;
  }
  if (digits.startsWith("00") && digits.length > 2) {
    return `tel:+${digits.slice(2)}`;
  }
  if (/^201[0125]\d{8}$/.test(digits)) {
    return `tel:+${digits}`;
  }
  if (/^1[0125]\d{8}$/.test(digits)) {
    return `tel:0${digits}`;
  }
  return `tel:${digits}`;
}

/**
 * تنسيق رقم الهاتف المصري لبناء رابط واتساب مباشر (wa.me) مع رسالة اختيارية
 */
export function formatEgyptianWhatsAppUrl(
  phone: string,
  message?: string
): string {
  const normalized = normalizeDigits(phone || "").trim();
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

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * التحقق من صحة صيغة UUID القياسية
 */
export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

/**
 * تقسيم مصفوفة إلى دفعات بحجم محدد لحماية استعلامات .in() من تجاوز حد طول الرابط
 */
export function chunkArray<T>(items: readonly T[], size: number = 100): T[][] {
  if (items.length === 0 || size <= 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * تطهير رقم الهاتف المحمول المصري بصيغة محلية موحدة (01xxxxxxxxx)
 */
export function sanitizePhoneNumber(input: string): string {
  let cleaned = normalizeDigits(input.trim()).replace(/[^\d+]/g, "");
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
 * تنسيق التاريخ والوقت بصيغة عربية مصرية بتوقيت القاهرة (Africa/Cairo)
 */
export function formatAdminDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  } catch {
    return dateStr;
  }
}

/**
 * تطهير رقم الواتساب الموحد بصيغة دولية صالحة لروابط wa.me (201xxxxxxxxx)
 */
export function sanitizeWhatsappNumber(input: string): string {
  let cleaned = normalizeDigits(input.trim()).replace(/[^\d]/g, "");
  if (cleaned.startsWith("0020")) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith("01") && cleaned.length === 11) {
    cleaned = "20" + cleaned.slice(1);
  } else if (cleaned.startsWith("1") && cleaned.length === 10) {
    cleaned = "20" + cleaned;
  }
  return cleaned;
}
