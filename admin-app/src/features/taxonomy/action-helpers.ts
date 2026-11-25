import type { CategoryInput, AreaInput } from "./types";

/**
 * توليد slug صالح للروابط ويدعم الحروف العربية والإنجليزية والأرقام
 */
export function slugify(text: string): string {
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
export function extractCategoryInput(input: FormData | CategoryInput) {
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
  }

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

/**
 * دالة مساعدة لاستخراج وتنظيف مدخلات المنطقة
 */
export function extractAreaInput(input: FormData | AreaInput) {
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
  }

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
