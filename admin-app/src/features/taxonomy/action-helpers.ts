import { isValidUuid } from "@/lib/utils";
import type { CategoryInput, AreaInput } from "./types";

export interface BaseTaxonomyInput {
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean | undefined;
}

export interface ExtractedCategoryInput extends BaseTaxonomyInput {
  icon: string | null;
  technician_title: string | null;
  plural_title: string | null;
  short_name: string | null;
}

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

function getTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function getNullableString(value: unknown): string | null {
  const trimmed = getTrimmedString(value);
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * استخراج وتنظيف الحقول المشتركة بين المهن والمناطق من FormData أو كائن الإدخال
 */
export function extractBaseTaxonomyInput(
  input: FormData | AreaInput
): BaseTaxonomyInput {
  if (input instanceof FormData) {
    const rawOrder = getTrimmedString(input.get("sort_order"));
    const parsedOrder = rawOrder ? Number(rawOrder) : 0;
    const sort_order = Number.isInteger(parsedOrder) ? parsedOrder : 0;

    const rawIsActive = input.get("is_active");
    const is_active =
      typeof rawIsActive === "string"
        ? rawIsActive === "true" || rawIsActive === "on"
        : undefined;

    return {
      name: getTrimmedString(input.get("name")),
      slug: getTrimmedString(input.get("slug")),
      sort_order,
      is_active,
    };
  }

  const sort_order =
    typeof input.sort_order === "number" && Number.isInteger(input.sort_order)
      ? input.sort_order
      : 0;

  const is_active =
    typeof input.is_active === "boolean" ? input.is_active : undefined;

  return {
    name: getTrimmedString(input.name),
    slug: getTrimmedString(input.slug),
    sort_order,
    is_active,
  };
}

/**
 * دالة مساعدة لاستخراج وتنظيف مدخلات المهنة
 */
export function extractCategoryInput(
  input: FormData | CategoryInput
): ExtractedCategoryInput {
  const base = extractBaseTaxonomyInput(input);

  if (input instanceof FormData) {
    return {
      ...base,
      icon: getNullableString(input.get("icon")),
      technician_title: getNullableString(input.get("technician_title")),
      plural_title: getNullableString(input.get("plural_title")),
      short_name: getNullableString(input.get("short_name")),
    };
  }

  return {
    ...base,
    icon: getNullableString(input.icon),
    technician_title: getNullableString(input.technician_title),
    plural_title: getNullableString(input.plural_title),
    short_name: getNullableString(input.short_name),
  };
}

/**
 * التحقق من صحة معرّف UUID للمهنة أو المنطقة
 */
export function validateTaxonomyId(
  id: string,
  entityLabel: string
): { ok: true; id: string } | { ok: false; error: string } {
  const cleanId = typeof id === "string" ? id.trim() : "";
  if (!cleanId || !isValidUuid(cleanId)) {
    return { ok: false, error: `معرّف ${entityLabel} غير صحيح.` };
  }
  return { ok: true, id: cleanId };
}

/**
 * التحقق من اسم التصنيف وتوليد الـ slug المعتمد
 */
export function resolveValidatedTaxonomyBase(
  name: string,
  slug: string,
  entityLabel: string
): { ok: true; slug: string } | { ok: false; error: string } {
  if (!name || name.length < 2) {
    return {
      ok: false,
      error: `اسم ${entityLabel} مطلوب ويجب ألا يقل عن حرفين.`,
    };
  }

  const resolvedSlug = slug ? slugify(slug) : slugify(name);
  if (!resolvedSlug) {
    return {
      ok: false,
      error: "تعذر توليد معرّف الرابط (Slug)، يُرجى إدخاله يدوياً.",
    };
  }

  return { ok: true, slug: resolvedSlug };
}
