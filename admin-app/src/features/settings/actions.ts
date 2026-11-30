"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError } from "@/lib/actions";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { revalidateTechnicianTags } from "@/lib/revalidate-technician";
import { normalizeDigits } from "@/lib/utils";
import type {
  ActionResult,
  PlanCode,
  SettingValueType,
  UpdateAppSettingInput,
  UpdateSubscriptionPlanInput,
} from "./types";

const VALID_PLAN_CODES = new Set<PlanCode>(["1m", "3m", "6m", "1y"]);

function validateSettingValue(
  value: string | number | boolean,
  valueType: SettingValueType
): { ok: true; value: string | number | boolean } | { ok: false; error: string } {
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

    const validation = validateSettingValue(input.value, input.value_type);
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
