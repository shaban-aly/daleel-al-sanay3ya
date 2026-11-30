import { createPublicClient } from "@/lib/supabase/public";

interface CategoryCountRow {
  category_id: string;
  technician_count: number;
}

/**
 * جلب خريطة أعداد الفنيين الظاهرين لكل تصنيف عبر دالة get_public_category_counts
 */
export async function getPublicCategoryCounts(): Promise<Map<string, number>> {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_public_category_counts");

  if (error) {
    throw new Error(`Failed to fetch category counts: ${error.message}`);
  }

  const counts = (data as CategoryCountRow[] | null) || [];
  const countsMap = new Map<string, number>();

  for (const row of counts) {
    if (row.category_id) {
      countsMap.set(row.category_id, Number(row.technician_count) || 0);
    }
  }

  return countsMap;
}
