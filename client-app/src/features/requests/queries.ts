import { getSearchFiltersData } from "@/features/search/queries";
import type { SearchFiltersData } from "@/features/search/types";

/**
 * جلب التصنيفات والمناطق النشطة لنموذج طلب فني عبر كاش الدليل العام
 */
export async function getRequestFormOptions(): Promise<SearchFiltersData> {
  return getSearchFiltersData();
}
