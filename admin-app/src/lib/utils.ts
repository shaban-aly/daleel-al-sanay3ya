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
function normalizeDigits(value: string): string {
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
