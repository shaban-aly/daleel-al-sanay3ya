"use server";

import { getPublicTechniciansByIds } from "./queries";
import type { FavoriteActionResult } from "./types";

/**
 * سيرفر أكشن لجلب تفاصيل الفنيين المفضلين بأمان من الـ View العام
 */
export async function getFavoriteTechniciansAction(
  ids: string[]
): Promise<FavoriteActionResult> {
  if (!Array.isArray(ids) || ids.length === 0) {
    return { success: true, data: [] };
  }

  try {
    const data = await getPublicTechniciansByIds(ids);
    return { success: true, data };
  } catch (err) {
    console.error("Failed to fetch favorite technicians in action:", err);
    return {
      success: false,
      data: [],
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
