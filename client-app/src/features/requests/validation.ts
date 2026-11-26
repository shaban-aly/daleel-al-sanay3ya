import { isValidUuid, sanitizeEgyptianPhone } from "@/lib/utils";
import {
  PREFERRED_TIME_OPTIONS,
  type PreferredTimeOption,
  type ServiceRequestFieldErrors,
  type ServiceRequestFormInput,
} from "./types";

export const MAX_REQUEST_DESCRIPTION_LENGTH = 1000;

const ALLOWED_PREFERRED_TIMES = new Set<string>(
  Object.keys(PREFERRED_TIME_OPTIONS)
);

export interface SanitizedServiceRequestInput {
  clientName: string;
  clientPhone: string;
  categoryId: string | null;
  customCategory: string | null;
  areaId: string;
  preferredTime: PreferredTimeOption;
  description: string | null;
}

/**
 * التحقق من صحة وتطهير مدخلات نموذج طلب فني عبر المنصة
 */
export function validateServiceRequestInput(input: ServiceRequestFormInput): {
  data: SanitizedServiceRequestInput;
  fieldErrors: ServiceRequestFieldErrors;
  isValid: boolean;
} {
  const clientName = (input.clientName ?? "").trim();
  const sanitizedPhone = sanitizeEgyptianPhone(input.clientPhone ?? "");
  const isOtherCategory = Boolean(input.isOtherCategory);
  const rawCategoryId = (input.categoryId ?? "").trim();
  const trimmedCustomCategory = (input.customCategory ?? "").trim();
  const areaId = (input.areaId ?? "").trim();
  const rawPreferredTime = (input.preferredTime ?? "").trim();
  const trimmedDescription = (input.description ?? "").trim();

  const fieldErrors: ServiceRequestFieldErrors = {};

  if (clientName.length < 2) {
    fieldErrors.clientName = "الاسم يجب أن يكون حرفين على الأقل.";
  } else if (clientName.length > 100) {
    fieldErrors.clientName = "الاسم يجب ألا يتجاوز 100 حرف.";
  }

  if (!sanitizedPhone) {
    fieldErrors.clientPhone =
      "يرجى إدخال رقم موبايل مصري صحيح (مثال: 010xxxxxxxx).";
  }

  let categoryId: string | null = null;
  let customCategory: string | null = null;

  if (isOtherCategory) {
    if (trimmedCustomCategory.length < 2) {
      fieldErrors.customCategory =
        "يرجى كتابة التخصص المطلوب (حرفين على الأقل).";
    } else if (trimmedCustomCategory.length > 100) {
      fieldErrors.customCategory = "اسم التخصص يجب ألا يتجاوز 100 حرف.";
    } else {
      customCategory = trimmedCustomCategory;
    }
  } else {
    if (!rawCategoryId || !isValidUuid(rawCategoryId)) {
      fieldErrors.categoryId = "يرجى اختيار التخصص أو المهنة المطلوبة.";
    } else {
      categoryId = rawCategoryId;
    }
  }

  if (!areaId || !isValidUuid(areaId)) {
    fieldErrors.areaId = "يرجى اختيار المنطقة في السويس.";
  }

  const preferredTime: PreferredTimeOption = ALLOWED_PREFERRED_TIMES.has(
    rawPreferredTime
  )
    ? (rawPreferredTime as PreferredTimeOption)
    : "asap";

  if (!ALLOWED_PREFERRED_TIMES.has(rawPreferredTime)) {
    fieldErrors.preferredTime = "يرجى اختيار الوقت المفضل للتواصل.";
  }

  if (trimmedDescription.length > MAX_REQUEST_DESCRIPTION_LENGTH) {
    fieldErrors.description = `وصف المشكلة يجب ألا يتجاوز ${MAX_REQUEST_DESCRIPTION_LENGTH} حرف.`;
  }

  return {
    data: {
      clientName,
      clientPhone: sanitizedPhone ?? "",
      categoryId,
      customCategory,
      areaId,
      preferredTime,
      description: trimmedDescription.length > 0 ? trimmedDescription : null,
    },
    fieldErrors,
    isValid: Object.keys(fieldErrors).length === 0,
  };
}
