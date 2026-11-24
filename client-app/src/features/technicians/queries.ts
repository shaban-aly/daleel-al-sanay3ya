import { createPublicServerClient } from "@/lib/supabase/server";
import type { PublicTechnician } from "./types";

/**
 * جلب بيانات فني موثق محدد بالمعرف من الـ View المحمي public_technicians
 */
export async function getPublicTechnicianById(
  id: string
): Promise<PublicTechnician | null> {
  if (!id) return null;

  try {
    const supabase = createPublicServerClient();

    const { data, error } = await supabase
      .from("public_technicians")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      if (error && error.code !== "PGRST116") {
        console.error("Error fetching public technician by id:", error);
      }
      return null;
    }

    return data as PublicTechnician;
  } catch (err) {
    console.error("Unexpected error in getPublicTechnicianById:", err);
    return null;
  }
}

/**
 * جلب إجمالي عدد الصنايعية الموثقين في الدليل العام
 */
export async function getPublicTechniciansCount(): Promise<number> {
  try {
    const supabase = createPublicServerClient();

    const { count, error } = await supabase
      .from("public_technicians")
      .select("*", { count: "exact", head: true });

    if (error || count === null) {
      if (error) {
        console.error("Error fetching public technicians count:", error);
      }
      return 0;
    }

    return count;
  } catch (err) {
    console.error("Unexpected error in getPublicTechniciansCount:", err);
    return 0;
  }
}

/**
 * جلب صنايعية مقترحين من نفس المهنة باستثناء الفني الحالي
 * يقرأ حصراً من View public_technicians
 */
export async function getRelatedPublicTechnicians(
  categoryId: string,
  excludeId: string,
  limit = 4
): Promise<PublicTechnician[]> {
  if (!categoryId) return [];

  try {
    const supabase = createPublicServerClient();

    let queryBuilder = supabase
      .from("public_technicians")
      .select("*")
      .eq("category_id", categoryId);

    if (excludeId) {
      queryBuilder = queryBuilder.neq("id", excludeId);
    }

    const { data, error } = await queryBuilder
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) {
      if (error) {
        console.error("Error fetching related public technicians:", error);
      }
      return [];
    }

    return data as PublicTechnician[];
  } catch (err) {
    console.error("Unexpected error in getRelatedPublicTechnicians:", err);
    return [];
  }
}
