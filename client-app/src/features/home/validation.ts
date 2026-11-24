import {
  CONTACT_SUBJECT_OPTIONS,
  type ContactFieldErrors,
  type ContactFormInput,
} from "./types";

export const MAX_CONTACT_MESSAGE_LENGTH = 2000;
const ALLOWED_SUBJECTS = new Set<string>(CONTACT_SUBJECT_OPTIONS);

/**
 * تطبيع رقم الهاتف من الأرقام العربية الهندية وإزالة الرموز غير الرقمية
 */
export function normalizeContactPhone(rawPhone: string): string {
  const westernDigits = rawPhone.replace(/[٠-٩]/g, (digit) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
  );

  let digits = westernDigits.replace(/\D/g, "");

  if (digits.startsWith("201") && digits.length === 12) {
    digits = `0${digits.slice(2)}`;
  } else if (
    digits.length === 10 &&
    (digits.startsWith("10") ||
      digits.startsWith("11") ||
      digits.startsWith("12") ||
      digits.startsWith("15"))
  ) {
    digits = `0${digits}`;
  }

  return digits;
}

/**
 * التحقق من حقول نموذج تواصل معنا وتطبيعها للإرسال
 */
export function validateContactInput(input: ContactFormInput) {
  const senderName = (input.senderName ?? "").trim();
  const phone = normalizeContactPhone(input.phone ?? "");
  const subject = (input.subject ?? "").trim();
  const message = (input.message ?? "").trim();
  const fieldErrors: ContactFieldErrors = {};

  if (senderName.length < 2) {
    fieldErrors.senderName = "الاسم بالكامل يجب أن يكون حرفين على الأقل.";
  } else if (senderName.length > 100) {
    fieldErrors.senderName = "الاسم بالكامل يجب ألا يتجاوز 100 حرف.";
  }

  if (!phone) {
    fieldErrors.phone = "يرجى إدخال رقم الموبايل أو الواتساب.";
  } else if (phone.length < 8 || phone.length > 20) {
    fieldErrors.phone = "رقم الهاتف يجب أن يكون بين 8 و20 رقماً.";
  }

  if (!subject) {
    fieldErrors.subject = "يرجى اختيار موضوع الرسالة.";
  } else if (
    !ALLOWED_SUBJECTS.has(subject) &&
    (subject.length < 2 || subject.length > 100)
  ) {
    fieldErrors.subject = "يرجى اختيار موضوع صحيح للرسالة.";
  }

  if (message.length < 10) {
    fieldErrors.message = "نص الرسالة يجب أن يكون 10 أحرف على الأقل.";
  } else if (message.length > MAX_CONTACT_MESSAGE_LENGTH) {
    fieldErrors.message = "نص الرسالة يجب ألا يتجاوز 2000 حرف.";
  }

  return {
    data: { senderName, phone, subject, message },
    fieldErrors,
    isValid: Object.keys(fieldErrors).length === 0,
  };
}
