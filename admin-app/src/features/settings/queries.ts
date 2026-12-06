import { getCachedAdminAccess } from "@/features/auth/queries";
import type {
  AppSettingRow,
  ContactOverrideConfig,
  SubscriptionPlanRow,
} from "./types";
import {
  CONTACT_OVERRIDE_ENABLED_KEY,
  CONTACT_OVERRIDE_NUMBERS_KEY,
  extractContactOverrideConfig,
} from "./utils";

export type { AppSettingRow, ContactOverrideConfig, SubscriptionPlanRow };

const DEFAULT_EXPIRING_SOON_DAYS = 5;

function parsePositiveExpiringDays(rawValue: unknown): number {
  const parsed =
    typeof rawValue === "number"
      ? rawValue
      : typeof rawValue === "string"
        ? Number(rawValue.trim())
        : Number.NaN;

  if (!Number.isFinite(parsed)) {
    return DEFAULT_EXPIRING_SOON_DAYS;
  }

  const floored = Math.floor(parsed);
  if (floored < 1 || floored > 90) {
    return DEFAULT_EXPIRING_SOON_DAYS;
  }

  return floored;
}

/**
 * جلب قيمة إعداد أيام التنبيه قبل انتهاء الاشتراك (expiring_soon_days)
 * مع التحقق من صلاحية الأدمن والرجوع الآمن للقيمة الافتراضية 5 عند الفقد أو الخطأ
 */
export async function getExpiringSoonDaysSetting(): Promise<number> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return DEFAULT_EXPIRING_SOON_DAYS;
  }

  try {
    const { data, error } = await access.supabase
      .from("app_settings")
      .select("value")
      .eq("key", "expiring_soon_days")
      .maybeSingle();

    if (error || !data) {
      if (error) {
        console.error(
          "Error fetching expiring_soon_days setting:",
          error.message
        );
      }
      return DEFAULT_EXPIRING_SOON_DAYS;
    }

    return parsePositiveExpiringDays(data.value);
  } catch (err) {
    console.error("Exception fetching expiring_soon_days setting:", err);
    return DEFAULT_EXPIRING_SOON_DAYS;
  }
}

/**
 * جلب باقات الاشتراك المعتمدة مرتبة حسب sort_order
 * يتحقق من صلاحية الأدمن عبر is_admin() ويستخدم أعمدة صريحة فقط
 */
export async function getAdminSubscriptionPlans(): Promise<
  SubscriptionPlanRow[]
> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  const { data, error } = await access.supabase
    .from("subscription_plans")
    .select("code, name_ar, duration_days, price_egp, is_active, sort_order")
    .order("sort_order", { ascending: true })
    .limit(20);

  if (error) {
    console.error("Error fetching subscription plans:", error.message);
    return [];
  }

  return (data as SubscriptionPlanRow[]) || [];
}

/**
 * جلب إعدادات المنصة مرتبة حسب sort_order
 * يتحقق من صلاحية الأدمن عبر is_admin() ويستخدم أعمدة صريحة فقط
 */
export async function getAdminAppSettings(): Promise<AppSettingRow[]> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  const { data, error } = await access.supabase
    .from("app_settings")
    .select(
      "key, value, group_name, label_ar, description_ar, value_type, is_public, sort_order, updated_at"
    )
    .order("sort_order", { ascending: true })
    .limit(100);

  if (error) {
    console.error("Error fetching app settings:", error.message);
    return [];
  }

  return (data as AppSettingRow[]) || [];
}

/**
 * جلب إعدادات تحويل أرقام التواصل (التفعيل + قائمة الأرقام) من app_settings
 * يتحقق من صلاحية الأدمن عبر is_admin() ويستخدم أعمدة صريحة فقط
 */
export async function getContactOverrideSetting(): Promise<ContactOverrideConfig> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return { enabled: false, numbers: [] };
  }

  try {
    const { data, error } = await access.supabase
      .from("app_settings")
      .select("key, value")
      .in("key", [CONTACT_OVERRIDE_ENABLED_KEY, CONTACT_OVERRIDE_NUMBERS_KEY]);

    if (error || !data) {
      if (error) {
        console.error(
          "Error fetching contact override settings:",
          error.message
        );
      }
      return { enabled: false, numbers: [] };
    }

    return extractContactOverrideConfig(
      data as Array<{ key: string; value: AppSettingRow["value"] }>
    );
  } catch (err) {
    console.error("Exception fetching contact override settings:", err);
    return { enabled: false, numbers: [] };
  }
}
