import type { AppSettingRow, ContactOverrideConfig } from "./types";

export const CONTACT_OVERRIDE_ENABLED_KEY =
  "technician_contact_override_enabled";
export const CONTACT_OVERRIDE_NUMBERS_KEY =
  "technician_contact_override_numbers";
export const MAX_CONTACT_OVERRIDE_NUMBERS = 50;

/**
 * استخراج إعدادات تحويل أرقام التواصل من صفوف app_settings بشكل آمن
 */
export function extractContactOverrideConfig(
  rows: ReadonlyArray<Pick<AppSettingRow, "key" | "value">>
): ContactOverrideConfig {
  let enabled = false;
  let numbers: string[] = [];

  for (const row of rows) {
    if (row.key === CONTACT_OVERRIDE_ENABLED_KEY) {
      enabled = row.value === true || row.value === "true";
    } else if (row.key === CONTACT_OVERRIDE_NUMBERS_KEY) {
      if (Array.isArray(row.value)) {
        numbers = row.value
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean);
      } else if (typeof row.value === "string") {
        try {
          const parsed: unknown = JSON.parse(row.value);
          if (Array.isArray(parsed)) {
            numbers = parsed
              .filter((item): item is string => typeof item === "string")
              .map((item) => item.trim())
              .filter(Boolean);
          }
        } catch {
          numbers = [];
        }
      }
    }
  }

  return {
    enabled,
    numbers: numbers.slice(0, MAX_CONTACT_OVERRIDE_NUMBERS),
  };
}
