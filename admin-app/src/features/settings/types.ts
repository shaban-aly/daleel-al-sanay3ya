export type PlanCode = "1m" | "3m" | "6m" | "1y";

export interface SubscriptionPlanRow {
  code: PlanCode;
  name_ar: string;
  duration_days: number;
  price_egp: number;
  is_active: boolean;
  sort_order: number;
}

export type SettingGroupName =
  | "contact"
  | "payment"
  | "subscriptions"
  | "general";

export type SettingValueType =
  | "string"
  | "number"
  | "boolean"
  | "phone"
  | "phone_list";

export interface AppSettingRow {
  key: string;
  value: string | number | boolean | string[];
  group_name: SettingGroupName;
  label_ar: string;
  description_ar: string | null;
  value_type: SettingValueType;
  is_public: boolean;
  sort_order: number;
  updated_at: string;
}

export type SettingsTab = "plans" | "platform";

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string };

export interface ContactOverrideConfig {
  enabled: boolean;
  numbers: string[];
}

export interface UpdateContactOverrideInput {
  enabled: boolean;
  numbers: string[];
}

export interface UpdateSubscriptionPlanInput {
  code: PlanCode;
  name_ar: string;
  duration_days: number;
  price_egp: number;
  is_active: boolean;
  sort_order: number;
}

export interface UpdateAppSettingInput {
  key: string;
  value: string | number | boolean;
  value_type: SettingValueType;
}
