"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { revalidateClientTags } from "@/lib/revalidate-client";
import type { CategoryInput, AreaInput, ActionResult } from "./types";

export type { CategoryInput, AreaInput, ActionResult };

/**
 * توليد slug صالح للروابط ويدعم الحروف العربية والإنجليزية والأرقام
 */
export async function generateSlug(text: string): Promise<string> {
  if (!text) return "";
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * دالة مساعدة لاستخراج وتنظيف مدخلات المهنة
 */
function extractCategoryInput(input: FormData | CategoryInput) {
  if (input instanceof FormData) {
    const rawName = (input.get("name") as string)?.trim() || "";
    const rawSlug = (input.get("slug") as string)?.trim() || "";
    const rawIcon = (input.get("icon") as string)?.trim() || null;
    const rawTechTitle =
      (input.get("technician_title") as string)?.trim() || null;
    const rawPluralTitle =
      (input.get("plural_title") as string)?.trim() || null;
    const rawShortName =
      (input.get("short_name") as string)?.trim() || null;
    const rawOrder = input.get("sort_order");
    const rawIsActive = input.get("is_active");

    const sort_order =
      rawOrder !== null && rawOrder !== undefined && rawOrder !== ""
        ? Number(rawOrder)
        : 0;
    const is_active =
      rawIsActive !== null
        ? rawIsActive === "true" || rawIsActive === "on"
        : true;

    return {
      name: rawName,
      slug: rawSlug,
      icon: rawIcon,
      technician_title: rawTechTitle,
      plural_title: rawPluralTitle,
      short_name: rawShortName,
      sort_order: isNaN(sort_order) ? 0 : sort_order,
      is_active,
    };
  } else {
    const name = input.name?.trim() || "";
    const slug = input.slug?.trim() || "";
    const icon = input.icon?.trim() || null;
    const technician_title = input.technician_title?.trim() || null;
    const plural_title = input.plural_title?.trim() || null;
    const short_name = input.short_name?.trim() || null;
    const sort_order =
      typeof input.sort_order === "number" && !isNaN(input.sort_order)
        ? input.sort_order
        : 0;
    const is_active =
      input.is_active !== undefined ? Boolean(input.is_active) : true;

    return {
      name,
      slug,
      icon,
      technician_title,
      plural_title,
      short_name,
      sort_order,
      is_active,
    };
  }
}

/**
 * دالة مساعدة لاستخراج وتنظيف مدخلات المنطقة
 */
function extractAreaInput(input: FormData | AreaInput) {
  if (input instanceof FormData) {
    const rawName = (input.get("name") as string)?.trim() || "";
    const rawSlug = (input.get("slug") as string)?.trim() || "";
    const rawOrder = input.get("sort_order");
    const rawIsActive = input.get("is_active");

    const sort_order =
      rawOrder !== null && rawOrder !== undefined && rawOrder !== ""
        ? Number(rawOrder)
        : 0;
    const is_active =
      rawIsActive !== null
        ? rawIsActive === "true" || rawIsActive === "on"
        : true;

    return {
      name: rawName,
      slug: rawSlug,
      sort_order: isNaN(sort_order) ? 0 : sort_order,
      is_active,
    };
  } else {
    const name = input.name?.trim() || "";
    const slug = input.slug?.trim() || "";
    const sort_order =
      typeof input.sort_order === "number" && !isNaN(input.sort_order)
        ? input.sort_order
        : 0;
    const is_active =
      input.is_active !== undefined ? Boolean(input.is_active) : true;

    return { name, slug, sort_order, is_active };
  }
}

// ============================================================
// عمليات المهن (Categories)
// ============================================================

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

    const resolvedSlug = data.slug
      ? await generateSlug(data.slug)
      : await generateSlug(data.name);

    if (!resolvedSlug) {
      return {
        success: false,
        error: "تعذر توليد معرّف الرابط (Slug)، يُرجى إدخاله يدوياً.",
      };
    }

    const supabase = await createServerClient();
    const { error } = await supabase.from("categories").insert({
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

    const resolvedSlug = data.slug
      ? await generateSlug(data.slug)
      : await generateSlug(data.name);

    if (!resolvedSlug) {
      return { success: false, error: "معرّف الرابط (Slug) مطلوب." };
    }

    const supabase = await createServerClient();
    const { error } = await supabase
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

    const supabase = await createServerClient();
    const { data: cat } = await supabase
      .from("categories")
      .select("slug")
      .eq("id", id)
      .maybeSingle();

    const { error } = await supabase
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

// ============================================================
// عمليات المناطق (Areas)
// ============================================================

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

    const resolvedSlug = data.slug
      ? await generateSlug(data.slug)
      : await generateSlug(data.name);

    if (!resolvedSlug) {
      return {
        success: false,
        error: "تعذر توليد معرّف الرابط (Slug)، يُرجى إدخاله يدوياً.",
      };
    }

    const supabase = await createServerClient();
    const { error } = await supabase.from("areas").insert({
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

    const resolvedSlug = data.slug
      ? await generateSlug(data.slug)
      : await generateSlug(data.name);

    if (!resolvedSlug) {
      return { success: false, error: "معرّف الرابط (Slug) مطلوب." };
    }

    const supabase = await createServerClient();
    const { error } = await supabase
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

    const supabase = await createServerClient();
    const { error } = await supabase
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
