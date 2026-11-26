"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError, resolveToggleConflictError } from "@/lib/actions";
import { resolveTaxonomyTechniciansTags } from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import {
  extractCategoryInput,
  resolveValidatedTaxonomyBase,
  validateTaxonomyId,
} from "./action-helpers";
import type { CategoryInput, AreaInput, ActionResult } from "./types";

export type { CategoryInput, AreaInput, ActionResult };

/**
 * إضافة مهنة جديدة
 */
export async function createCategory(
  input: FormData | CategoryInput
): Promise<ActionResult> {
  try {
    const data = extractCategoryInput(input);
    const baseValidation = resolveValidatedTaxonomyBase(
      data.name,
      data.slug,
      "المهنة"
    );
    if (!baseValidation.ok) {
      return { success: false, error: baseValidation.error };
    }
    const resolvedSlug = baseValidation.slug;

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase.from("categories").insert({
      name: data.name,
      slug: resolvedSlug,
      icon: data.icon,
      technician_title: data.technician_title,
      plural_title: data.plural_title,
      short_name: data.short_name,
      sort_order: data.sort_order,
      is_active: data.is_active ?? true,
    });

    if (error) {
      console.error("Error creating category:", error);
      return {
        success: false,
        error: mapMutationError(error, "فشلت إضافة المهنة.", {
          "23505":
            "اسم المهنة أو الرابط اللطيف (Slug) مستخدم بالفعل. يُرجى اختيار اسم أو معرّف فريد.",
        }),
      };
    }

    revalidatePath("/taxonomy");
    revalidatePath("/technicians");
    revalidatePath("/subscriptions");
    await revalidateClientTags([
      "taxonomy:categories",
      "home:featured",
      `category:${resolvedSlug}`,
    ]);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in createCategory:", err);
    return { success: false, error: "حدث خطأ غير متوقع أثناء إضافة المهنة." };
  }
}

/**
 * تعديل بيانات مهنة حالية
 */
export async function updateCategory(
  id: string,
  input: FormData | CategoryInput
): Promise<ActionResult> {
  try {
    const idCheck = validateTaxonomyId(id, "المهنة");
    if (!idCheck.ok) {
      return { success: false, error: idCheck.error };
    }
    const validId = idCheck.id;

    const data = extractCategoryInput(input);
    const baseValidation = resolveValidatedTaxonomyBase(
      data.name,
      data.slug,
      "المهنة"
    );
    if (!baseValidation.ok) {
      return { success: false, error: baseValidation.error };
    }
    const resolvedSlug = baseValidation.slug;

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: existing, error: fetchError } = await access.supabase
      .from("categories")
      .select("slug")
      .eq("id", validId)
      .maybeSingle();

    if (fetchError) {
      console.error("Error fetching category before update:", fetchError);
      return {
        success: false,
        error: mapMutationError(fetchError, "تعذر التحقق من بيانات المهنة."),
      };
    }

    if (!existing) {
      return { success: false, error: "المهنة غير موجودة." };
    }

    const { data: updated, error } = await access.supabase
      .from("categories")
      .update({
        name: data.name,
        slug: resolvedSlug,
        icon: data.icon,
        technician_title: data.technician_title,
        plural_title: data.plural_title,
        short_name: data.short_name,
        sort_order: data.sort_order,
        ...(data.is_active !== undefined ? { is_active: data.is_active } : {}),
      })
      .eq("id", validId)
      .select("id, slug")
      .maybeSingle();

    if (error) {
      console.error("Error updating category:", error);
      return {
        success: false,
        error: mapMutationError(error, "فشل تعديل المهنة.", {
          "23505":
            "اسم المهنة أو الرابط اللطيف (Slug) مستخدم بالفعل في مهنة أخرى.",
        }),
      };
    }

    if (!updated) {
      return { success: false, error: "المهنة غير موجودة." };
    }

    revalidatePath("/taxonomy");
    revalidatePath("/technicians");
    revalidatePath("/subscriptions");

    const oldSlug = existing.slug;
    const baseTags = [
      "taxonomy:categories",
      `category:${updated.slug}`,
      ...(oldSlug && oldSlug !== updated.slug ? [`category:${oldSlug}`] : []),
    ];
    const tags = await resolveTaxonomyTechniciansTags(
      access.supabase,
      "category_id",
      validId,
      baseTags
    );
    await revalidateClientTags(tags);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in updateCategory:", err);
    return { success: false, error: "حدث خطأ غير متوقع أثناء تعديل المهنة." };
  }
}

/**
 * تبديل حالة تفعيل المهنة (نشط / معطل)
 */
export async function toggleCategoryActive(
  id: string,
  currentStatus: boolean
): Promise<ActionResult> {
  try {
    if (typeof currentStatus !== "boolean") {
      return { success: false, error: "الحالة الحالية غير صالحة." };
    }

    const idCheck = validateTaxonomyId(id, "المهنة");
    if (!idCheck.ok) {
      return { success: false, error: idCheck.error };
    }
    const validId = idCheck.id;

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase
      .from("categories")
      .update({ is_active: !currentStatus })
      .eq("id", validId)
      .eq("is_active", currentStatus)
      .select("id, slug")
      .maybeSingle();

    if (error) {
      console.error("Error toggling category status:", error);
      return {
        success: false,
        error: mapMutationError(error, "فشل تغيير حالة المهنة."),
      };
    }

    if (!data) {
      const errorMessage = await resolveToggleConflictError(
        access.supabase
          .from("categories")
          .select("id")
          .eq("id", validId)
          .maybeSingle(),
        {
          lookupErrorLog: "Error fetching category after empty toggle:",
          lookupFallback: "فشل تغيير حالة المهنة.",
          notFound: "المهنة غير موجودة.",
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
      "category_id",
      validId,
      ["taxonomy:categories", `category:${data.slug}`]
    );
    await revalidateClientTags(tags);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in toggleCategoryActive:", err);
    return { success: false, error: "حدث خطأ غير متوقع أثناء تغيير الحالة." };
  }
}
