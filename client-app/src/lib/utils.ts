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

/**
 * تطهير رقم الهاتف المصري لاستخدامه في رابط اتصال tel:
 * يحول الأرقام العربية إلى إنجليزية، يزيل الرموز والمسافات،
 * ويتأكد من إبقاء الصفر البادئ للصيغة المحلية (01xxxxxxxxx).
 */
export function formatTelUrl(phone: string): string {
  if (!phone) return "";

  // تحويل الأرقام العربية الهندية (٠-٩) إلى إنجليزية (0-9)
  const normalized = phone.replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d))
  );

  // إزالة أي رموز غير رقمية
  const digits = normalized.replace(/\D/g, "");

  // إذا كان الرقم يبدأ بـ 20 وكان بطول 12 رقماً، نحوله إلى 01xxxxxxxxx
  if (digits.startsWith("20") && digits.length === 12) {
    return `tel:0${digits.slice(2)}`;
  }

  // إذا كان الرقم 10 أرقام (بدون الصفر البادئ مثل 1012345678)، نضيف الصفر
  if (digits.length === 10 && (digits.startsWith("10") || digits.startsWith("11") || digits.startsWith("12") || digits.startsWith("15"))) {
    return `tel:0${digits}`;
  }

  return `tel:${digits}`;
}

/**
 * بناء رابط واتساب مصري صحيح ومطهر دولياً (https://wa.me/201xxxxxxxxx)
 * يضمن تحويل الأرقام وحذف الصفر البادئ وإضافة كود مصر الدولي (20).
 */
export function formatEgyptianWhatsAppUrl(whatsapp: string, message?: string): string {
  if (!whatsapp) return "";

  // تحويل الأرقام العربية الهندية (٠-٩) إلى إنجليزية
  const normalized = whatsapp.replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d))
  );

  let digits = normalized.replace(/\D/g, "");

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
  } else if (digits.length === 10 && (digits.startsWith("10") || digits.startsWith("11") || digits.startsWith("12") || digits.startsWith("15"))) {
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
  const normalized = phone.replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d))
  );
  const digits = normalized.replace(/\D/g, "");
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

  const normalized = trimmed.replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d))
  );

  let digits = normalized.replace(/\D/g, "");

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
