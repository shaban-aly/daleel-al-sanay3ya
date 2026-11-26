import {
  formatEgyptianWhatsAppUrl,
  sanitizePhoneNumber,
} from "@/lib/utils";
import type { TechnicianListItem } from "./types";

export const EXPIRING_SOON_DAYS = 5;
const EXPIRING_SOON_MS = EXPIRING_SOON_DAYS * 24 * 60 * 60 * 1000;

/**
 * تحديد ما إذا كان الصنايعي معتمداً ونشطاً وينتهي اشتراكه خلال 5 أيام أو أقل
 */
export function isTechnicianExpiringSoon(tech: TechnicianListItem): boolean {
  if (
    tech.verification_status !== "approved" ||
    !tech.is_active ||
    !tech.subscription_ends_at
  ) {
    return false;
  }
  const endMs = new Date(tech.subscription_ends_at).getTime();
  if (Number.isNaN(endMs)) return false;
  const nowMs = Date.now();
  return endMs > nowMs && endMs <= nowMs + EXPIRING_SOON_MS;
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
  const message = `أهلاً يا أستاذ ${tech.full_name}، نذكّرك من إدارة دليل الصنايعية بأن اشتراك حسابك متبقي عليه ${days} أيام فقط. يمكنك تجديد الاشتراك من حسابك لضمان استمرار ظهورك للعملاء في الدليل.`;
  return formatEgyptianWhatsAppUrl(tech.whatsapp || tech.phone, message);
}

export interface SubscriptionBadgeState {
  status: "none" | "expired" | "expiring" | "active";
  days: number | null;
  isWarning: boolean;
}

/**
 * استخراج حالة عرض الأيام المتبقية بشكل متسق مع عتبة 5 أيام
 */
export function getSubscriptionBadgeState(
  tech: TechnicianListItem
): SubscriptionBadgeState {
  if (!tech.subscription_ends_at) {
    return { status: "none", days: null, isWarning: true };
  }

  const days = tech.days_remaining;
  if (days === null || days <= 0 || !tech.is_subscription_active) {
    return { status: "expired", days: null, isWarning: true };
  }

  if (days <= EXPIRING_SOON_DAYS) {
    return { status: "expiring", days, isWarning: true };
  }

  return { status: "active", days, isWarning: false };
}
