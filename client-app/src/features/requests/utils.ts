import type { SearchAreaItem, SearchCategoryItem } from "@/features/search/types";
import { isValidUuid, safeDecodeURIComponent } from "@/lib/utils";
import { OTHER_CATEGORY_VALUE } from "./types";

export function resolveInitialCategory(
  param: string | null,
  categories: SearchCategoryItem[]
): string {
  if (!param) return "";
  const trimmed = param.trim();
  if (!trimmed) return "";
  if (trimmed === "other" || trimmed === OTHER_CATEGORY_VALUE) {
    return OTHER_CATEGORY_VALUE;
  }
  const decoded = safeDecodeURIComponent(trimmed);
  const match = categories.find(
    (c) =>
      (isValidUuid(trimmed) && c.id === trimmed) ||
      c.slug === trimmed ||
      c.slug === decoded
  );
  return match?.id ?? "";
}

export function resolveInitialArea(
  param: string | null,
  areas: SearchAreaItem[]
): string {
  if (!param) return "";
  const trimmed = param.trim();
  if (!trimmed) return "";
  const decoded = safeDecodeURIComponent(trimmed);
  const match = areas.find(
    (a) =>
      (isValidUuid(trimmed) && a.id === trimmed) ||
      a.slug === trimmed ||
      a.slug === decoded
  );
  return match?.id ?? "";
}
