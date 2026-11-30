import { getCachedAdminAccess } from "@/features/auth/queries";
import type { AppSettingRow, SubscriptionPlanRow } from "./types";

export type { AppSettingRow, SubscriptionPlanRow };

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
