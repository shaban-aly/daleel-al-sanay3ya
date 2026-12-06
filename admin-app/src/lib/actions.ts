import { isValidUuid } from "@/lib/utils";

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string };

/**
 * استخراج وتنظيف معرّف UUID صالح أو إرجاع null عند عدم صلاحيته
 */
export function parseValidUuid(value: unknown): string | null {
  if (!isValidUuid(value)) return null;
  return value.trim();
}

/**
 * التحقق من أن القيمة عدد صحيح موجب ضمن النطاق المسموح
 */
export function isValidPositiveInt(
  value: unknown,
  min: number,
  max: number
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

const URI_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * التحقق من سلامة المسار النسبي داخل التخزين ومنع اختراق المسارات أو الروابط الخارجية
 */
export function sanitizeStoragePath(
  path: string | null | undefined,
  expectedPrefix?: string
): string | null {
  if (typeof path !== "string") return null;

  const trimmed = path.trim();
  if (!trimmed) return null;

  if (
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.includes("\0") ||
    trimmed.startsWith("/") ||
    URI_SCHEME_REGEX.test(trimmed)
  ) {
    return null;
  }

  if (expectedPrefix && !trimmed.startsWith(expectedPrefix)) {
    return null;
  }

  return trimmed;
}

const POSTGRES_ERROR_MAP: Record<string, string> = {
  "23505": "السجل موجود مسبقاً أو القيمة مكررة",
  "22P02": "صيغة البيانات المدخلة غير صالحة",
};

const RPC_MESSAGE_MAP: Array<[string, string]> = [
  [
    "Pending subscription request exists",
    "يوجد طلب اشتراك قيد المراجعة بالفعل لهذا الصنايعي",
  ],
  [
    "Pending subscription request not found",
    "طلب الاشتراك المعلق غير موجود",
  ],
  ["Subscription request not found", "طلب الاشتراك غير موجود"],
  ["Request has already been reviewed", "تمت مراجعة هذا الطلب مسبقاً"],
  [
    "Admin note is required when overriding subscription plan days",
    "يجب كتابة ملاحظة الإدارة عند تعديل مدة الاشتراك عن الباقة المطلوبة",
  ],
  [
    "Cannot delete self-registered technician",
    "لا يمكن حذف حساب صنايعي مسجّل ذاتياً؛ يمكنك تعطيله بدلاً من الحذف",
  ],
  [
    "Technician ID and verification flag are required",
    "معرف الصنايعي وحالة التوثيق مطلوبان",
  ],
  [
    "Technician ID and bypass flag are required",
    "معرف الصنايعي وحالة استثناء التواصل مطلوبان",
  ],
  ["Technician ID is required", "معرف الصنايعي مطلوب"],
  ["Technician not found", "الصنايعي غير موجود"],
  ["Invalid target account", "الحساب المستهدف غير صالح لهذا الإجراء"],
  ["Client profile not found", "ملف العميل غير موجود"],
  ["Client profile already purged", "تم حذف وتطهير هذا الحساب بالفعل"],
  ["Forbidden: Admin access required", "غير مصرح لك بتنفيذ هذا الإجراء"],
  ["Not authorized", "غير مصرح لك بتنفيذ هذا الإجراء"],
];

/**
 * تحويل أخطاء قاعدة البيانات و RPC إلى رسائل عربية آمنة دون كشف التفاصيل الخام
 */
export function mapMutationError(
  error: { code?: string; message?: string } | null | undefined,
  fallbackMessage: string,
  customMap?: Record<string, string>
): string {
  if (!error) return fallbackMessage;

  const code = typeof error.code === "string" ? error.code.trim() : "";
  const message = typeof error.message === "string" ? error.message.trim() : "";

  if (customMap) {
    if (code && customMap[code]) {
      return customMap[code];
    }
    if (message) {
      if (customMap[message]) {
        return customMap[message];
      }
      for (const [key, mapped] of Object.entries(customMap)) {
        if (key && message.includes(key)) {
          return mapped;
        }
      }
    }
  }

  if (code && POSTGRES_ERROR_MAP[code]) {
    return POSTGRES_ERROR_MAP[code];
  }

  if (message) {
    for (const [pattern, mapped] of RPC_MESSAGE_MAP) {
      if (message.includes(pattern)) {
        return mapped;
      }
    }
  }

  return fallbackMessage;
}

/**
 * تحديد رسالة الخطأ المناسبة عند تعارض التحديث التفاؤلي لتبديل الحالة (حذف أو تعديل متزامن)
 */
export async function resolveToggleConflictError(
  lookup: PromiseLike<{
    data: { id: string } | null;
    error: { code?: string; message?: string } | null;
  }>,
  messages: {
    lookupErrorLog: string;
    lookupFallback: string;
    notFound: string;
    conflict: string;
  }
): Promise<string> {
  const { data: existing, error: lookupError } = await lookup;

  if (lookupError) {
    console.error(messages.lookupErrorLog, lookupError.message ?? lookupError);
    return mapMutationError(lookupError, messages.lookupFallback);
  }

  if (!existing) {
    return messages.notFound;
  }

  return messages.conflict;
}
