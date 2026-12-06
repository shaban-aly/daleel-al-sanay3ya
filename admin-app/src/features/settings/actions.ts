"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError } from "@/lib/actions";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { revalidateTechnicianTags } from "@/lib/revalidate-technician";
import { normalizeDigits, sanitizePhoneNumber } from "@/lib/utils";
import type {
  ActionResult,
  ContactOverrideConfig,
  PlanCode,
  SettingValueType,
  UpdateAppSettingInput,
  UpdateContactOverrideInput,
  UpdateSubscriptionPlanInput,
} from "./types";
import {
  CONTACT_OVERRIDE_ENABLED_KEY,
  CONTACT_OVERRIDE_NUMBERS_KEY,
  MAX_CONTACT_OVERRIDE_NUMBERS,
} from "./utils";

const VALID_PLAN_CODES = new Set<PlanCode>(["1m", "3m", "6m", "1y"]);

function validateSettingValue(
  key: string,
  value: string | number | boolean,
  valueType: SettingValueType
): { ok: true; value: string | number | boolean } | { ok: false; error: string } {
  if (key === "expiring_soon_days") {
    const rawStr =
      typeof value === "number"
        ? String(value)
        : normalizeDigits(String(value ?? "")).trim();
    const raw = typeof value === "number" ? value : Number(rawStr);
    if (!rawStr || !Number.isInteger(raw) || raw < 1 || raw > 90) {
      return {
        ok: false,
        error:
          "يجب أن يكون عدد أيام التنبيه قبل انتهاء الاشتراك عدداً صحيحاً بين 1 و 90 يوماً.",
      };
    }
    return { ok: true, value: raw };
  }

  if (valueType === "boolean") {
    if (typeof value !== "boolean") {
      return { ok: false, error: "قيمة الإعداد يجب أن تكون منطقية (صحيح/خطأ)." };
    }
    return { ok: true, value };
  }

  if (valueType === "number") {
    const raw =
      typeof value === "number"
        ? value
        : Number(normalizeDigits(String(value ?? "")).trim());
    if (!Number.isFinite(raw) || raw < 0) {
      return { ok: false, error: "يُرجى إدخال رقم صحيح غير سالب." };
    }
    return { ok: true, value: raw };
  }

  if (valueType === "phone") {
    const normalized = normalizeDigits(String(value ?? "")).trim();
    const cleaned = normalized.replace(/[\s\-()]/g, "");
    if (!cleaned || !/^\+?\d{7,15}$/.test(cleaned)) {
      return {
        ok: false,
        error: "يُرجى إدخال رقم هاتف صحيح (من 7 إلى 15 رقماً).",
      };
    }
    return { ok: true, value: cleaned };
  }

  const text = String(value ?? "").trim();
  return { ok: true, value: text };
}

/**
 * تحديث بيانات باقة اشتراك (الاسم، المدة، السعر، التفعيل، الترتيب)
 */
export async function updateSubscriptionPlanAction(
  input: UpdateSubscriptionPlanInput
): Promise<ActionResult> {
  try {
    if (!VALID_PLAN_CODES.has(input.code)) {
      return { success: false, error: "رمز الباقة غير صالح." };
    }

    const nameAr = (input.name_ar ?? "").trim();
    if (!nameAr) {
      return { success: false, error: "يُرجى إدخال اسم الباقة بالعربية." };
    }

    if (
      !Number.isInteger(input.duration_days) ||
      input.duration_days < 1 ||
      input.duration_days > 730
    ) {
      return {
        success: false,
        error: "مدة الباقة يجب أن تكون عدداً صحيحاً بين 1 و 730 يوماً.",
      };
    }

    if (!Number.isFinite(input.price_egp) || input.price_egp < 1) {
      return {
        success: false,
        error: "سعر الباقة يجب أن يكون 1 جنيه مصري على الأقل.",
      };
    }

    if (typeof input.is_active !== "boolean") {
      return { success: false, error: "حالة تفعيل الباقة غير صالحة." };
    }

    if (!Number.isInteger(input.sort_order)) {
      return { success: false, error: "ترتيب العرض يجب أن يكون عدداً صحيحاً." };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase
      .from("subscription_plans")
      .update({
        name_ar: nameAr,
        duration_days: input.duration_days,
        price_egp: Math.round(input.price_egp),
        is_active: input.is_active,
        sort_order: input.sort_order,
      })
      .eq("code", input.code);

    if (error) {
      if (
        error.message.includes("At least one active subscription plan is required")
      ) {
        return {
          success: false,
          error: "يجب أن تبقى باقة اشتراك واحدة مفعّلة على الأقل.",
        };
      }

      console.error("Error updating subscription plan:", error);
      return {
        success: false,
        error: mapMutationError(error, "فشل تحديث بيانات الباقة."),
      };
    }

    revalidatePath("/settings");
    await revalidateTechnicianTags(["subscription-plans"]);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in updateSubscriptionPlanAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء تحديث باقة الاشتراك.",
    };
  }
}

/**
 * تحديث قيمة إعداد من إعدادات المنصة
 */
export async function updateAppSettingAction(
  input: UpdateAppSettingInput
): Promise<ActionResult> {
  try {
    const key = (input.key ?? "").trim();
    if (!key) {
      return { success: false, error: "مفتاح الإعداد غير صالح." };
    }

    if (
      key === CONTACT_OVERRIDE_ENABLED_KEY ||
      key === CONTACT_OVERRIDE_NUMBERS_KEY ||
      input.value_type === "phone_list"
    ) {
      return {
        success: false,
        error:
          "يتم تحديث إعدادات تحويل أرقام التواصل عبر لوحة أرقام الإدارة المخصصة (updateContactOverrideAction).",
      };
    }

    const validation = validateSettingValue(key, input.value, input.value_type);
    if (!validation.ok) {
      return { success: false, error: validation.error };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase
      .from("app_settings")
      .update({
        value: validation.value,
        updated_by: access.user.id,
      })
      .eq("key", key);

    if (error) {
      console.error("Error updating app setting:", error);
      return {
        success: false,
        error: mapMutationError(error, "فشل حفظ الإعداد."),
      };
    }

    revalidatePath("/settings");
    revalidatePath("/");
    revalidatePath("/technicians");
    await Promise.all([
      revalidateClientTags(["settings:public"]),
      revalidateTechnicianTags(["settings:public"]),
    ]);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in updateAppSettingAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حفظ الإعداد.",
    };
  }
}

const EGYPTIAN_MOBILE_REGEX = /^01[0125][0-9]{8}$/;

/**
 * تحديث إعدادات تحويل اتصالات الفنيين لأرقام الإدارة ذرياً عبر RPC
 */
export async function updateContactOverrideAction(
  input: UpdateContactOverrideInput
): Promise<ActionResult<ContactOverrideConfig>> {
  try {
    if (typeof input?.enabled !== "boolean") {
      return { success: false, error: "حالة تفعيل الميزة غير صالحة." };
    }

    if (!Array.isArray(input?.numbers)) {
      return { success: false, error: "قائمة الأرقام غير صالحة." };
    }

    const cleanedNumbers: string[] = [];
    const seenNumbers = new Set<string>();

    for (let i = 0; i < input.numbers.length; i += 1) {
      const entry = input.numbers[i];
      if (typeof entry !== "string") {
        return {
          success: false,
          error: `الرقم رقم ${i + 1} غير صالح.`,
        };
      }

      const trimmed = entry.trim();
      if (!trimmed) {
        continue;
      }

      const stripped = normalizeDigits(trimmed).replace(/[\s\-().]/g, "");
      if (!stripped || /[^\d+]/.test(stripped)) {
        return {
          success: false,
          error: `الرقم رقم ${i + 1} غير صالح. يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).`,
        };
      }

      const canonical = sanitizePhoneNumber(stripped);
      if (!EGYPTIAN_MOBILE_REGEX.test(canonical)) {
        return {
          success: false,
          error: `الرقم رقم ${i + 1} غير صالح. يجب أن يكون رقم موبايل مصري (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).`,
        };
      }

      if (seenNumbers.has(canonical)) {
        return {
          success: false,
          error: `يوجد تكرار في الرقم ${canonical} (الصف رقم ${i + 1}).`,
        };
      }

      seenNumbers.add(canonical);
      cleanedNumbers.push(canonical);

      if (cleanedNumbers.length > MAX_CONTACT_OVERRIDE_NUMBERS) {
        return {
          success: false,
          error: `الحد الأقصى المسموح به هو ${MAX_CONTACT_OVERRIDE_NUMBERS} رقماً.`,
        };
      }
    }

    if (input.enabled && cleanedNumbers.length === 0) {
      return {
        success: false,
        error: "يرجى إدخال رقم هاتف مصري صحيح واحد على الأقل قبل تفعيل التحويل.",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase.rpc("admin_update_contact_override", {
      p_enabled: input.enabled,
      p_numbers: cleanedNumbers,
    });

    if (error) {
      console.error("Error updating contact override settings:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل حفظ إعدادات تحويل أرقام التواصل.", {
          "At least one valid phone number is required to enable contact override":
            "يرجى إدخال رقم هاتف مصري صحيح واحد على الأقل قبل تفعيل التحويل.",
          "Invalid contact override numbers list":
            "قائمة أرقام الإدارة غير صالحة أو تحتوي على تكرار.",
        }),
      };
    }

    revalidatePath("/settings");
    revalidatePath("/technicians");
    await revalidateClientTags(["settings:contact-override"]);

    return {
      success: true,
      data: {
        enabled: input.enabled,
        numbers: cleanedNumbers,
      },
    };
  } catch (err) {
    console.error("Unexpected error in updateContactOverrideAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حفظ إعدادات تحويل أرقام التواصل.",
    };
  }
}
