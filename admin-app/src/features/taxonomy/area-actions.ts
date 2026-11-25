"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { extractAreaInput, slugify } from "./action-helpers";
import type { AreaInput, ActionResult } from "./types";

/**
 * إضافة منطقة جديدة
 */
export async function createArea(
  input: FormData | AreaInput
): Promise<ActionResult> {
  try {
    const data = extractAreaInput(input);

    if (!data.name || data.name.length < 2) {
      return {
        success: false,
        error: "اسم المنطقة مطلوب ويجب ألا يقل عن حرفين.",
      };
    }

    const resolvedSlug = data.slug ? slugify(data.slug) : slugify(data.name);

    if (!resolvedSlug) {
      return {
        success: false,
        error: "تعذر توليد معرّف الرابط (Slug)، يُرجى إدخاله يدوياً.",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase.from("areas").insert({
      name: data.name,
      slug: resolvedSlug,
      sort_order: data.sort_order,
      is_active: data.is_active,
    });

    if (error) {
      console.error("Error creating area:", error);
      if (error.code === "23505") {
        return {
          success: false,
          error:
            "اسم المنطقة أو الرابط اللطيف (Slug) مستخدم بالفعل. يُرجى اختيار اسم أو معرّف فريد.",
        };
      }
      return { success: false, error: error.message || "فشلت إضافة المنطقة." };
    }

    revalidatePath("/taxonomy");
    await revalidateClientTags(["taxonomy:areas"]);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in createArea:", err);
    return { success: false, error: "حدث خطأ غير متوقع أثناء إضافة المنطقة." };
  }
}

/**
 * تعديل بيانات منطقة حالية
 */
export async function updateArea(
  id: string,
  input: FormData | AreaInput
): Promise<ActionResult> {
  try {
    if (!id) {
      return { success: false, error: "معرّف المنطقة غير صحيح." };
    }

    const data = extractAreaInput(input);

    if (!data.name || data.name.length < 2) {
      return {
        success: false,
        error: "اسم المنطقة مطلوب ويجب ألا يقل عن حرفين.",
      };
    }

    const resolvedSlug = data.slug ? slugify(data.slug) : slugify(data.name);

    if (!resolvedSlug) {
      return { success: false, error: "معرّف الرابط (Slug) مطلوب." };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase
      .from("areas")
      .update({
        name: data.name,
        slug: resolvedSlug,
        sort_order: data.sort_order,
      })
      .eq("id", id);

    if (error) {
      console.error("Error updating area:", error);
      if (error.code === "23505") {
        return {
          success: false,
          error:
            "اسم المنطقة أو الرابط اللطيف (Slug) مستخدم بالفعل في منطقة أخرى.",
        };
      }
      return { success: false, error: error.message || "فشل تعديل المنطقة." };
    }

    revalidatePath("/taxonomy");
    await revalidateClientTags(["taxonomy:areas"]);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in updateArea:", err);
    return { success: false, error: "حدث خطأ غير متوقع أثناء تعديل المنطقة." };
  }
}

/**
 * تبديل حالة تفعيل المنطقة (نشط / معطل)
 */
export async function toggleAreaActive(
  id: string,
  currentStatus: boolean
): Promise<ActionResult> {
  try {
    if (!id) {
      return { success: false, error: "معرّف المنطقة غير صحيح." };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase
      .from("areas")
      .update({ is_active: !currentStatus })
      .eq("id", id);

    if (error) {
      console.error("Error toggling area status:", error);
      return {
        success: false,
        error: error.message || "فشل تغيير حالة المنطقة.",
      };
    }

    revalidatePath("/taxonomy");
    await revalidateClientTags(["taxonomy:areas"]);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in toggleAreaActive:", err);
    return { success: false, error: "حدث خطأ غير متوقع أثناء تغيير الحالة." };
  }
}
