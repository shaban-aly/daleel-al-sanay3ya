import {
  formatEgyptianWhatsAppUrl,
  sanitizePhoneNumber,
  sanitizeWhatsappNumber,
} from "@/lib/utils";
import type { TechnicianListItem } from "./types";

export const DEFAULT_EXPIRING_SOON_DAYS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_FULL_NAME_LENGTH = 100;
const MAX_BIO_LENGTH = 1000;

/**
 * التحقق المسبق في الواجهة من صحة الحقول الأساسية للصنايعي قبل رفع الصورة
 */
export function validateTechnicianFormFields(input: {
  fullName: string;
  categoryId: string;
  areaId: string;
  phone: string;
  whatsapp: string;
  bio: string;
}): string | null {
  const trimmedName = input.fullName.trim();
  if (!trimmedName || trimmedName.length < 2) {
    return "يرجى إدخال اسم الصنايعي الكامل (حرفان على الأقل)";
  }
  if (trimmedName.length > MAX_FULL_NAME_LENGTH) {
    return `الاسم الكامل يجب ألا يتجاوز ${MAX_FULL_NAME_LENGTH} حرف`;
  }
  if (!input.categoryId) {
    return "يرجى اختيار مهنة الصنايعي";
  }
  if (!input.areaId) {
    return "يرجى اختيار المنطقة التابع لها";
  }
  if (!input.phone.trim()) {
    return "يرجى إدخال رقم هاتف الصنايعي";
  }
  const cleanPhone = sanitizePhoneNumber(input.phone);
  if (!/^01[0125][0-9]{8}$/.test(cleanPhone)) {
    return "رقم الهاتف غير صالح، يجب أن يكون رقم محمول مصري (01xxxxxxxxx)";
  }
  if (!input.whatsapp.trim()) {
    return "يرجى إدخال رقم الواتساب";
  }
  const cleanWhatsapp = sanitizeWhatsappNumber(input.whatsapp);
  if (!/^201[0125][0-9]{8}$/.test(cleanWhatsapp)) {
    return "رقم الواتساب غير صالح، يجب أن يبدأ بـ 01 أو 201 ويتكون من أرقام صحيحة";
  }
  if (input.bio.trim().length > MAX_BIO_LENGTH) {
    return `النبذة المختصرة يجب ألا تتجاوز ${MAX_BIO_LENGTH} حرف`;
  }
  return null;
}

/**
 * تحديد ما إذا كان الصنايعي معتمداً ونشطاً ولا يوجد لديه إيصال معلق وينتهي اشتراكه خلال المدة المحددة أو أقل
 */
export function isTechnicianExpiringSoon(
  tech: TechnicianListItem,
  expiringSoonDays: number = DEFAULT_EXPIRING_SOON_DAYS
): boolean {
  if (
    tech.has_pending_receipt ||
    tech.verification_status !== "approved" ||
    !tech.is_active ||
    !tech.subscription_ends_at
  ) {
    return false;
  }
  const endMs = new Date(tech.subscription_ends_at).getTime();
  if (Number.isNaN(endMs)) return false;
  const nowMs = Date.now();
  const safeDays =
    Number.isFinite(expiringSoonDays) && expiringSoonDays > 0
      ? Math.floor(expiringSoonDays)
      : DEFAULT_EXPIRING_SOON_DAYS;
  return endMs > nowMs && endMs <= nowMs + safeDays * DAY_MS;
}

/**
 * توحيد رقم الهاتف المصري إلى الصيغة المحلية ذات الـ 11 رقماً (01xxxxxxxxx)
 * للمقارنة العابرة لحقلي الهاتف والواتساب
 */
export function normalizeCanonicalEgyptianPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = sanitizePhoneNumber(raw).replace(/\D/g, "");
  if (/^01[0125]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^01\d{9}$/.test(cleaned)) {
    return cleaned;
  }
  return cleaned.length >= 9 ? cleaned : null;
}

/**
 * اكتشاف الصنايعية الذين يشتركون في نفس رقم الهاتف أو الواتساب مع حساب آخر
 */
export function computeDuplicatePhoneIds(
  technicians: readonly TechnicianListItem[]
): Set<string> {
  const phoneOwners = new Map<string, Set<string>>();

  for (const tech of technicians) {
    const candidates = [
      normalizeCanonicalEgyptianPhone(tech.phone),
      normalizeCanonicalEgyptianPhone(tech.whatsapp),
    ];

    for (const normalized of candidates) {
      if (!normalized) continue;
      let owners = phoneOwners.get(normalized);
      if (!owners) {
        owners = new Set<string>();
        phoneOwners.set(normalized, owners);
      }
      owners.add(tech.id);
    }
  }

  const duplicateTechIds = new Set<string>();
  for (const owners of phoneOwners.values()) {
    if (owners.size > 1) {
      for (const id of owners) {
        duplicateTechIds.add(id);
      }
    }
  }

  return duplicateTechIds;
}

function formatCairoDayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * التحقق مما إذا كان التاريخ يقع في نفس اليوم الحالي بتوقيت القاهرة
 */
export function isSameCairoDay(isoDate: string | null | undefined): boolean {
  if (!isoDate) return false;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  return formatCairoDayKey(parsed) === formatCairoDayKey(new Date());
}

/**
 * بناء رابط واتساب تذكير بتجديد الاشتراك مع رسالة عربية جاهزة
 */
export function formatExpiryReminderWhatsAppUrl(
  tech: TechnicianListItem
): string {
  const days =
    tech.days_remaining && tech.days_remaining > 0 ? tech.days_remaining : 1;
  const daysLabel =
    days === 1
      ? "يوم واحد فقط"
      : days === 2
        ? "يومان فقط"
        : days <= 10
          ? `${days} أيام فقط`
          : `${days} يوماً فقط`;
  const message = `أهلاً يا أستاذ ${tech.full_name}، نذكّرك من إدارة دليل الصنايعية بأن اشتراك حسابك متبقي عليه ${daysLabel}. يمكنك تجديد الاشتراك من حسابك لضمان استمرار ظهورك للعملاء في الدليل.`;
  return formatEgyptianWhatsAppUrl(tech.whatsapp || tech.phone, message);
}

/**
 * حساب الأيام المتبقية وحالة الاشتراك على الواجهة
 */
export function computeSubscriptionState(endsAt: string | null): {
  daysRemaining: number | null;
  isActive: boolean;
} {
  if (!endsAt) {
    return { daysRemaining: null, isActive: false };
  }
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end)) {
    return { daysRemaining: null, isActive: false };
  }
  const diffMs = end - Date.now();
  return {
    daysRemaining: Math.ceil(diffMs / (1000 * 60 * 60 * 24)),
    isActive: diffMs > 0,
  };
}

/**
 * تنسيق التاريخ والوقت بتوقيت القاهرة بالعربية
 */
export function formatCairoDateTime(isoDate: string | null | undefined): string {
  if (!isoDate) return "غير متوفر";
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export interface SubscriptionBadgeState {
  status: "none" | "expired" | "expiring" | "active";
  days: number | null;
  isWarning: boolean;
}

/**
 * استخراج حالة عرض الأيام المتبقية بشكل متسق مع عتبة التنبيه المحددة
 */
export function getSubscriptionBadgeState(
  tech: TechnicianListItem,
  expiringSoonDays: number = DEFAULT_EXPIRING_SOON_DAYS
): SubscriptionBadgeState {
  if (!tech.subscription_ends_at) {
    return { status: "none", days: null, isWarning: true };
  }

  const days = tech.days_remaining;
  if (days === null || days <= 0 || !tech.is_subscription_active) {
    return { status: "expired", days: null, isWarning: true };
  }

  const safeDays =
    Number.isFinite(expiringSoonDays) && expiringSoonDays > 0
      ? Math.floor(expiringSoonDays)
      : DEFAULT_EXPIRING_SOON_DAYS;

  if (days <= safeDays) {
    return { status: "expiring", days, isWarning: true };
  }

  return { status: "active", days, isWarning: false };
}
