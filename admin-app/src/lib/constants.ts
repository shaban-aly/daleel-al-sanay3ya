/**
 * أرقام وبيانات التواصل الإدارية الثابتة
 * معرّفة مركزياً داخل الكود لتسهيل صيانتها أو استبدال مصدرها لاحقاً
 */

// رقم الموبايل المحلي للإدارة
export const ADMIN_PHONE_NUMBER = "+201019979315";
export const APP_NAME = "دليل الصنايعية";
export const APP_TAGLINE = "لوحة التحكم في دليل الصنايعية";
// رقم الواتساب بالصيغة الدولية بدون '+'
export const ADMIN_WHATSAPP_NUMBER = "201019979315";

export interface AdminContactInfo {
  phone: string;
  whatsapp: string;
}

/**
 * دالة مساعدة معيارية لجلب بيانات التواصل مع الإدارة.
 * حالياً تعيد القيم الثابتة من الكود، ومصممة بصيغة async لسهولة تحويل مصدرها
 * ليُجلب من قاعدة البيانات مستقبلاً دون كسر أي استدعاءات سابقة.
 */
export async function getAdminContact(): Promise<AdminContactInfo> {
  return {
    phone: ADMIN_PHONE_NUMBER,
    whatsapp: ADMIN_WHATSAPP_NUMBER,
  };
}

/**
 * دالة بديلة مطابقة لمسمى getAdminContactConfig لتلبية كافة التسميات البرمجية
 */
export async function getAdminContactConfig(): Promise<AdminContactInfo> {
  return getAdminContact();
}

export function getTurnstileSiteKey(): string {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
}
