"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError, resolveToggleConflictError } from "@/lib/actions";
import { resolveTaxonomyTechniciansTags } from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import {
  extractBaseTaxonomyInput,
  resolveValidatedTaxonomyBase,
  validateTaxonomyId,
} from "./action-helpers";
import type { AreaInput, ActionResult } from "./types";

/**
 * إضافة منطقة جديدة
 */
export async function createArea(
  input: FormData | AreaInput
): Promise<ActionResult> {
  try {
    const data = extractBaseTaxonomyInput(input);
    const baseValidation = resolveValidatedTaxonomyBase(
      data.name,
      data.slug,
      "المنطقة"
    );
    if (!baseValidation.ok) {
      return { success: false, error: baseValidation.error };
    }
    const resolvedSlug = baseValidation.slug;

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase.from("areas").insert({
      name: data.name,
      slug: resolvedSlug,
      sort_order: data.sort_order,
      is_active: data.is_active ?? true,
    });

    if (error) {
      console.error("Error creating area:", error);
      return {
        success: false,
        error: mapMutationError(error, "فشلت إضافة المنطقة.", {
          "23505":
            "اسم المنطقة أو الرابط اللطيف (Slug) مستخدم بالفعل. يُرجى اختيار اسم أو معرّف فريد.",
        }),
      };
    }

    revalidatePath("/taxonomy");
    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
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
    const idCheck = validateTaxonomyId(id, "المنطقة");
    if (!idCheck.ok) {
      return { success: false, error: idCheck.error };
    }
    const validId = idCheck.id;

    const data = extractBaseTaxonomyInput(input);
    const baseValidation = resolveValidatedTaxonomyBase(
      data.name,
      data.slug,
      "المنطقة"
    );
    if (!baseValidation.ok) {
      return { success: false, error: baseValidation.error };
    }
    const resolvedSlug = baseValidation.slug;

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: updated, error } = await access.supabase
      .from("areas")
      .update({
        name: data.name,
        slug: resolvedSlug,
        sort_order: data.sort_order,
        ...(data.is_active !== undefined ? { is_active: data.is_active } : {}),
      })
      .eq("id", validId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Error updating area:", error);
      return {
        success: false,
        error: mapMutationError(error, "فشل تعديل المنطقة.", {
          "23505":
            "اسم المنطقة أو الرابط اللطيف (Slug) مستخدم بالفعل في منطقة أخرى.",
        }),
      };
    }

    if (!updated) {
      return { success: false, error: "المنطقة غير موجودة." };
    }

    revalidatePath("/taxonomy");
    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    const tags = await resolveTaxonomyTechniciansTags(
      access.supabase,
      "area_id",
      validId,
      ["taxonomy:areas"]
    );
    await revalidateClientTags(tags);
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
    if (typeof currentStatus !== "boolean") {
      return { success: false, error: "الحالة الحالية غير صالحة." };
    }

    const idCheck = validateTaxonomyId(id, "المنطقة");
    if (!idCheck.ok) {
      return { success: false, error: idCheck.error };
    }
    const validId = idCheck.id;

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase
      .from("areas")
      .update({ is_active: !currentStatus })
      .eq("id", validId)
      .eq("is_active", currentStatus)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Error toggling area status:", error);
      return {
        success: false,
        error: mapMutationError(error, "فشل تغيير حالة المنطقة."),
      };
    }

    if (!data) {
      const errorMessage = await resolveToggleConflictError(
        access.supabase
          .from("areas")
          .select("id")
          .eq("id", validId)
          .maybeSingle(),
        {
          lookupErrorLog: "Error fetching area after empty toggle:",
          lookupFallback: "فشل تغيير حالة المنطقة.",
          notFound: "المنطقة غير موجودة.",
          conflict: "تم تحديث الحالة مسبقاً، يرجى تحديث الصفحة.",
        }
      );
      return { success: false, error: errorMessage };
    }

    revalidatePath("/taxonomy");
    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    revalidatePath("/subscriptions");
    const tags = await resolveTaxonomyTechniciansTags(
      access.supabase,
      "area_id",
      validId,
      ["taxonomy:areas"]
    );
    await revalidateClientTags(tags);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in toggleAreaActive:", err);
    return { success: false, error: "حدث خطأ غير متوقع أثناء تغيير الحالة." };
  }
}
