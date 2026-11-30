type ClassValue =
  | string
  | number
  | boolean
  | undefined
  | null
  | { [key: string]: unknown }
  | ClassValue[];

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * التحقق من صحة المعرف الفريد UUID
 */
export function isValidUuid(value: string): boolean {
  return typeof value === "string" && UUID_REGEX.test(value);
}

/**
 * تهريب محارف LIKE الخاصة في PostgREST (\ و % و _)
 */
export function escapePostgrestLike(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * تنقية رمز نصي قبل تمريره داخل تعبير .or() في PostgREST
 */
export function sanitizePostgrestOrToken(raw: string): string {
  return raw
    .replace(/[,()"\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * تحويل الأرقام العربية الشرقية (٠-٩) إلى أرقام إنجليزية (0-9)
 */
export function normalizeArabicDigits(raw: string): string {
  if (!raw) return "";
  return raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function extractPhoneDigits(raw: string): string {
  return normalizeArabicDigits(raw).replace(/\D/g, "");
}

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

/**
 * تطهير رقم الهاتف المصري لاستخدامه في رابط اتصال tel:
 * يحول الأرقام العربية إلى إنجليزية، يزيل الرموز والمسافات،
 * ويتأكد من إبقاء الصفر البادئ للصيغة المحلية (01xxxxxxxxx).
 */
export function formatTelUrl(phone: string): string {
  if (!phone) return "";

  const digits = extractPhoneDigits(phone);

  // إذا كان الرقم يبدأ بـ 20 وكان بطول 12 رقماً، نحوله إلى 01xxxxxxxxx
  if (digits.startsWith("20") && digits.length === 12) {
    return `tel:0${digits.slice(2)}`;
  }

  // إذا كان الرقم 10 أرقام (بدون الصفر البادئ مثل 1012345678)، نضيف الصفر
  if (digits.length === 10 && /^1[0125]/.test(digits)) {
    return `tel:0${digits}`;
  }

  return `tel:${digits}`;
}

/**
 * بناء رابط واتساب مصري صحيح ومطهر دولياً (https://wa.me/201xxxxxxxxx)
 * يضمن تحويل الأرقام وحذف الصفر البادئ وإضافة كود مصر الدولي (20).
 */
export function formatEgyptianWhatsAppUrl(
  whatsapp: string,
  message?: string
): string {
  if (!whatsapp) return "";

  let digits = extractPhoneDigits(whatsapp);

  // إذا بدأ بـ 002 نحذف 00
  if (digits.startsWith("002")) {
    digits = digits.slice(2);
  }

  // إذا بدأ بـ 20 نبقيه كما هو
  if (digits.startsWith("20") && digits.length === 12) {
    // جاهز
  } else if (digits.startsWith("0") && digits.length === 11) {
    // 01xxxxxxxxx -> 201xxxxxxxxx
    digits = `20${digits.slice(1)}`;
  } else if (digits.length === 10 && /^1[0125]/.test(digits)) {
    // 1xxxxxxxxx -> 201xxxxxxxxx
    digits = `20${digits}`;
  }

  const base = `https://wa.me/${digits}`;
  if (message) {
    return `${base}?text=${encodeURIComponent(message)}`;
  }
  return base;
}

/**
 * تنسيق رقم الهاتف للعرض البصري (dir="ltr" tabular-nums)
 * مثال: 0101 234 5678
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return "";
  const digits = extractPhoneDigits(phone);
  if (digits.length === 11 && digits.startsWith("0")) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

/**
 * ربط المهنة بمتغير اللون الخاص بها (--cat-1 إلى --cat-12)
 * بناءً على sort_order أو ترقيم محدد
 */
export function getCategoryColorVar(sortOrder: number = 0): string {
  const index = (Math.abs(sortOrder) % 12) + 1;
  return `--cat-${index}`;
}

/**
 * تطهير والتحقق من رقم الموبايل المصري (010 / 011 / 012 / 015)
 * يحول الأرقام العربية الشرقية إلى إنجليزية، يزيل الرموز والمسافات،
 * ويعيد الرقم بصيغة 01xxxxxxxxx أو null إذا كان فارغاً أو غير صالح.
 */
export function sanitizeEgyptianPhone(input: string): string | null {
  if (!input) return null;

  const trimmed = input.trim();
  if (!trimmed) return null;

  let digits = extractPhoneDigits(trimmed);

  if (digits.startsWith("0020")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("20") && digits.length === 12) {
    digits = digits.slice(2);
  }

  if (digits.length === 10 && /^1[0125][0-9]{8}$/.test(digits)) {
    digits = `0${digits}`;
  }

  if (/^01[0125][0-9]{8}$/.test(digits)) {
    return digits;
  }

  return null;
}

/**
 * فك تشفير مكونات الروابط بأمان دون رمي استثناء عند النصوص غير الصالحة
 */
export function safeDecodeURIComponent(value: string): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * تنسيق التاريخ بالعربية (مثال: نوفمبر 2026)
 */
export function formatArabicDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "long",
    });
  } catch {
    return "";
  }
}
