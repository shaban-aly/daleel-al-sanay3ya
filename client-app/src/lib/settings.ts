import { CACHE_TAGS, cachedQuery } from "@/lib/cache";
import {
  ADMIN_PHONE_NUMBER,
  ADMIN_WHATSAPP_NUMBER,
} from "@/lib/constants";
import { createPublicClient } from "@/lib/supabase/public";

export interface PublicAppSettings {
  admin_phone: string;
  admin_whatsapp: string;
}

const DEFAULT_PUBLIC_APP_SETTINGS: PublicAppSettings = {
  admin_phone: ADMIN_PHONE_NUMBER,
  admin_whatsapp: ADMIN_WHATSAPP_NUMBER,
};

interface PublicAppSettingRow {
  key: string;
  value: unknown;
}

function parseStringSetting(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  return fallback;
}

const getCachedPublicAppSettings = cachedQuery(
  async (): Promise<PublicAppSettings> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("public_app_settings")
      .select("key, value");

    if (error) {
      throw new Error(`Failed to fetch public_app_settings: ${error.message}`);
    }

    const rows = (data ?? []) as PublicAppSettingRow[];
    const map = new Map<string, unknown>(rows.map((row) => [row.key, row.value]));

    return {
      admin_phone: parseStringSetting(
        map.get("admin_phone"),
        DEFAULT_PUBLIC_APP_SETTINGS.admin_phone
      ),
      admin_whatsapp: parseStringSetting(
        map.get("admin_whatsapp"),
        DEFAULT_PUBLIC_APP_SETTINGS.admin_whatsapp
      ),
    };
  },
  ["public-app-settings"],
  {
    tags: [CACHE_TAGS.publicSettings],
    revalidate: 86400,
  }
);

/**
 * جلب إعدادات المنصة العامة عبر عميل عام عديم الحالة وكاش ISR (24 ساعة)
 * مع fallback آمن إلى الثوابت الافتراضية عند تعذر الاتصال.
 */
export async function getPublicAppSettings(): Promise<PublicAppSettings> {
  try {
    return await getCachedPublicAppSettings();
  } catch (err) {
    console.error("[settings] Falling back to default public settings:", err);
    return DEFAULT_PUBLIC_APP_SETTINGS;
  }
}
