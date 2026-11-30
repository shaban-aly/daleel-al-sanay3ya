/**
 * الثوابت المركزية لبوابة الصنايعية (technician-app)
 */

export const APP_NAME = "دليل الصنايعية";
export const APP_TAGLINE = "بوابة الصنايعية — انضم وتابع ملفك واشتراكك";
export const APP_DESCRIPTION =
  "بوابة الصنايعية المستقلة لإدارة الملف الشخصي، توثيق الهوية، متابعة إحصائيات التفاعل، وتجديد الاشتراك في دليل الصنايعية بالسويس.";

// رقم الموبايل المحلي لإدارة المنصة
export const ADMIN_PHONE_NUMBER = "01019979315";

// رقم الواتساب بالصيغة الدولية بدون '+'
export const ADMIN_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_ADMIN_WHATSAPP?.trim() || "201019979315";

// بيانات محافظ التحويل المالي لتجديد الاشتراك
export const VODAFONE_CASH_NUMBER =
  process.env.NEXT_PUBLIC_VODAFONE_CASH_NUMBER?.trim() || "01019979315";

export const INSTAPAY_HANDLE =
  process.env.NEXT_PUBLIC_INSTAPAY_HANDLE?.trim() || "";

export const DEVELOPER_NAME = "Shaban Aly";
export const DEVELOPER_WEBSITE_URL = "https://www.shabanaly.site";

export interface AdminContactInfo {
  phone: string;
  whatsapp: string;
  whatsappLink: string;
  phoneLink: string;
}

/**
 * جلب بيانات التواصل المركزية مع إدارة دليل الصنايعية
 */
export function getAdminContact(): AdminContactInfo {
  const defaultMessage =
    "السلام عليكم، أحتاج مساعدة بخصوص حسابي في بوابة الصنايعية.";
  return {
    phone: ADMIN_PHONE_NUMBER,
    whatsapp: ADMIN_WHATSAPP_NUMBER,
    whatsappLink: `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(defaultMessage)}`,
    phoneLink: `tel:${ADMIN_PHONE_NUMBER}`,
  };
}

/**
 * رابط تطبيق الدليل العام للعملاء (client-app) بدون شرطة مائلة نهائية
 */
export function getClientAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_CLIENT_APP_URL?.trim() ||
    process.env.CLIENT_APP_URL?.trim() ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
}

/**
 * التحقق مما إذا كان رابط البوابة مضبوطاً صراحةً في متغيرات البيئة للإنتاج
 */
export function isConfiguredProductionSiteUrl(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SITE_URL?.trim());
}

/**
 * الرابط الأساسي لبوابة الصنايعية (technician-app) بدون شرطة مائلة نهائية
 */
export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3002"
  ).replace(/\/+$/, "");
}

/**
 * مفتاح موقع Cloudflare Turnstile لحماية نماذج المصادقة (اختياري)
 */
export function getTurnstileSiteKey(): string {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
}
