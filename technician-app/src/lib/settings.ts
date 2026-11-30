import { CACHE_TAGS, cachedQuery } from "@/lib/cache";
import {
  ADMIN_PHONE_NUMBER,
  ADMIN_WHATSAPP_NUMBER,
  INSTAPAY_HANDLE,
  VODAFONE_CASH_NUMBER,
} from "@/lib/constants";
import { createPublicClient } from "@/lib/supabase/public";

export interface PublicAppSettings {
  adminPhone: string;
  adminWhatsapp: string;
  vodafoneCashNumber: string;
  instapayHandle: string;
  expiringSoonDays: number;
}

const DEFAULT_EXPIRING_SOON_DAYS = 5;

const DEFAULT_PUBLIC_SETTINGS: PublicAppSettings = {
  adminPhone: ADMIN_PHONE_NUMBER,
  adminWhatsapp: ADMIN_WHATSAPP_NUMBER,
  vodafoneCashNumber: VODAFONE_CASH_NUMBER,
  instapayHandle: INSTAPAY_HANDLE,
  expiringSoonDays: DEFAULT_EXPIRING_SOON_DAYS,
};

function parseNonEmptyString(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed) return trimmed;
  }
  return fallback;
}

function parseOptionalString(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    return value.trim();
  }
  return fallback;
}

function parsePositiveInt(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.floor(value);
  }
  if (typeof value === "string") {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return fallback;
}

const fetchPublicAppSettings = cachedQuery(
  async (): Promise<PublicAppSettings> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("public_app_settings")
      .select("key, value");

    if (error) {
      throw new Error(`Failed to fetch public_app_settings: ${error.message}`);
    }

    const map = new Map<string, unknown>();
    for (const row of data ?? []) {
      if (row && typeof row.key === "string") {
        map.set(row.key, row.value);
      }
    }

    return {
      adminPhone: parseNonEmptyString(
        map.get("admin_phone"),
        DEFAULT_PUBLIC_SETTINGS.adminPhone
      ),
      adminWhatsapp: parseNonEmptyString(
        map.get("admin_whatsapp"),
        DEFAULT_PUBLIC_SETTINGS.adminWhatsapp
      ),
      vodafoneCashNumber: parseNonEmptyString(
        map.get("vodafone_cash_number"),
        DEFAULT_PUBLIC_SETTINGS.vodafoneCashNumber
      ),
      instapayHandle: parseOptionalString(
        map.get("instapay_handle"),
        DEFAULT_PUBLIC_SETTINGS.instapayHandle
      ),
      expiringSoonDays: parsePositiveInt(
        map.get("expiring_soon_days"),
        DEFAULT_PUBLIC_SETTINGS.expiringSoonDays
      ),
    };
  },
  ["settings", "public"],
  {
    tags: [CACHE_TAGS.publicSettings],
    revalidate: 3600,
  }
);

/**
 * جلب الإعدادات العامة للمنصة مع الكاش (ISR) والرجوع الآمن إلى ثوابت constants.ts
 */
export async function getPublicAppSettings(): Promise<PublicAppSettings> {
  try {
    return await fetchPublicAppSettings();
  } catch (err) {
    console.error("[settings] Falling back to default public settings:", err);
    return DEFAULT_PUBLIC_SETTINGS;
  }
}
