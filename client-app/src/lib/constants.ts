import { formatEgyptianWhatsAppUrl, formatTelUrl } from "./utils";

/**
 * الثوابت المركزية لتطبيق الدليل العام للعملاء
 */

export const APP_NAME = "دليل الصنايعية";
export const APP_TAGLINE = "الصنايعي اللي محتاجه في السويس في ثواني";
export const APP_DESCRIPTION = "الدليل المباشر للوصول السريع إلى الصنايعية والفنيين المعتمدين في السويس، مع اتصال وواتساب فوري وبدون تسجيل حساب.";

export const DEVELOPER_NAME = "Shaban Aly";
export const DEVELOPER_WEBSITE_URL = "https://www.shabanaly.site";

export const DEFAULT_OG_IMAGE = "/og.jpg";
export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;

export const ITEMS_PER_PAGE = 12;

// رقم الموبايل المحلي لإدارة المنصة
export const ADMIN_PHONE_NUMBER = "01019979315";

// رقم الواتساب بالصيغة الدولية بدون '+'
export const ADMIN_WHATSAPP_NUMBER = "201019979315";

// عدد الأيام الافتراضي لتنبيه قرب انتهاء الاشتراك
export const DEFAULT_EXPIRING_SOON_DAYS = 5;

export interface AdminContactInfo {
  phone: string;
  whatsapp: string;
  whatsappLink: string;
  phoneLink: string;
}

/**
 * جلب بيانات التواصل المركزية مع إدارة دليل الصنايعية
 * مع دعم تمرير القيم الديناميكية من إعدادات المنصة العامة
 */
export function getAdminContact(overrides?: {
  phone?: string | null;
  whatsapp?: string | null;
}): AdminContactInfo {
  const defaultMessage =
    "السلام عليكم، محتاج مساعدة أو استفسار بخصوص دليل الصنايعية بالسويس.";
  const phone = overrides?.phone?.trim() || ADMIN_PHONE_NUMBER;
  const whatsapp = overrides?.whatsapp?.trim() || ADMIN_WHATSAPP_NUMBER;

  return {
    phone,
    whatsapp,
    whatsappLink:
      formatEgyptianWhatsAppUrl(whatsapp, defaultMessage) ||
      `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(defaultMessage)}`,
    phoneLink: formatTelUrl(phone) || `tel:${ADMIN_PHONE_NUMBER}`,
  };
}

/**
 * رابط بوابة الصنايعية المستقلة (technician-app)
 * يقرأ من NEXT_PUBLIC_TECHNICIAN_APP_URL مع fallback للمنفذ 3002
 */
export function getTechnicianPortalUrl(): string {
  return process.env.NEXT_PUBLIC_TECHNICIAN_APP_URL || "http://localhost:3002";
}

/**
 * الرابط الأساسي للموقع العام (client-app) بدون شرطة مائلة نهائية
 */
export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "http://localhost:3000";
}

/**
 * مفتاح موقع Cloudflare Turnstile لحماية نماذج المصادقة (اختياري)
 */
export function getTurnstileSiteKey(): string {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
}
