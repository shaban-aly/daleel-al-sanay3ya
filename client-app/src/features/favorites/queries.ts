import { getPublicTechnicianById } from "@/features/technicians/queries";
import { isValidUuid } from "@/lib/utils";
import type { PublicTechnician } from "./types";

/**
 * جلب بيانات الفنيين المحددين بمجموعة معرفات عبر إعادة استخدام كاش كل فني فردياً
 * يمنع تضخم مفاتيح الكاش ويحافظ على العزل الحبيبي بوسم technician:<id>
 */
export async function getPublicTechniciansByIds(
  ids: string[]
): Promise<PublicTechnician[]> {
  if (!Array.isArray(ids) || ids.length === 0) {
    return [];
  }

  const validIds = Array.from(
    new Set(
      ids
        .filter((id): id is string => typeof id === "string")
        .map((id) => id.trim())
        .filter(isValidUuid)
    )
  )
    .sort()
    .slice(0, 100);

  if (validIds.length === 0) {
    return [];
  }

  const results = await Promise.all(
    validIds.map((id) => getPublicTechnicianById(id))
  );

  return results.filter((tech): tech is PublicTechnician => tech !== null);
}
