"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { extractCategoryInput, slugify } from "./action-helpers";
import type { CategoryInput, AreaInput, ActionResult } from "./types";

export type { CategoryInput, AreaInput, ActionResult };

/**
 * توليد slug صالح للروابط ويدعم الحروف العربية والإنجليزية والأرقام
 */
export async function generateSlug(text: string): Promise<string> {
  return slugify(text);
}

/**
 * إضافة مهنة جديدة
 */
export async function createCategory(
  input: FormData | CategoryInput
): Promise<ActionResult> {
  try {
    const data = extractCategoryInput(input);

    if (!data.name || data.name.length < 2) {
      return { success: false, error: "اسم المهنة مطلوب ويجب ألا يقل عن حرفين." };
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

    const { error } = await access.supabase.from("categories").insert({
      name: data.name,
      slug: resolvedSlug,
      icon: data.icon,
      technician_title: data.technician_title,
      plural_title: data.plural_title,
      short_name: data.short_name,
      sort_order: data.sort_order,
      is_active: data.is_active,
    });

    if (error) {
      console.error("Error creating category:", error);
      if (error.code === "23505") {
        return {
          success: false,
          error:
            "اسم المهنة أو الرابط اللطيف (Slug) مستخدم بالفعل. يُرجى اختيار اسم أو معرّف فريد.",
        };
      }
      return { success: false, error: error.message || "فشلت إضافة المهنة." };
    }

    revalidatePath("/taxonomy");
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
    if (!id) {
      return { success: false, error: "معرّف المهنة غير صحيح." };
    }

    const data = extractCategoryInput(input);

    if (!data.name || data.name.length < 2) {
      return { success: false, error: "اسم المهنة مطلوب ويجب ألا يقل عن حرفين." };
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
      .from("categories")
      .update({
        name: data.name,
        slug: resolvedSlug,
        icon: data.icon,
        technician_title: data.technician_title,
        plural_title: data.plural_title,
        short_name: data.short_name,
        sort_order: data.sort_order,
      })
      .eq("id", id);

    if (error) {
      console.error("Error updating category:", error);
      if (error.code === "23505") {
        return {
          success: false,
          error:
            "اسم المهنة أو الرابط اللطيف (Slug) مستخدم بالفعل في مهنة أخرى.",
        };
      }
      return { success: false, error: error.message || "فشل تعديل المهنة." };
    }

    revalidatePath("/taxonomy");
    await revalidateClientTags([
      "taxonomy:categories",
      "home:featured",
      `category:${resolvedSlug}`,
    ]);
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
    if (!id) {
      return { success: false, error: "معرّف المهنة غير صحيح." };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: cat } = await access.supabase
      .from("categories")
      .select("slug")
      .eq("id", id)
      .maybeSingle();

    const { error } = await access.supabase
      .from("categories")
      .update({ is_active: !currentStatus })
      .eq("id", id);

    if (error) {
      console.error("Error toggling category status:", error);
      return {
        success: false,
        error: error.message || "فشل تغيير حالة المهنة.",
      };
    }

    revalidatePath("/taxonomy");
    const tags = ["taxonomy:categories", "home:featured"];
    if (cat?.slug) {
      tags.push(`category:${cat.slug}`);
    }
    await revalidateClientTags(tags);
    return { success: true };
  } catch (err) {
    console.error("Unexpected error in toggleCategoryActive:", err);
    return { success: false, error: "حدث خطأ غير متوقع أثناء تغيير الحالة." };
  }
}
