import { createPublicServerClient } from "@/lib/supabase/server";
import type { PublicTechnician } from "./types";

/**
 * جلب بيانات فني موثق محدد بالمعرف من الـ View المحمي public_technicians
 */
export async function getPublicTechnicianById(
  id: string
): Promise<PublicTechnician | null> {
  if (!id) return null;

  const supabase = createPublicServerClient();

  const { data, error } = await supabase
    .from("public_technicians")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    return null;
  }

  return data as PublicTechnician;
}

/**
 * جلب إجمالي عدد الصنايعية الموثقين في الدليل العام
 */
export async function getPublicTechniciansCount(): Promise<number> {
  const supabase = createPublicServerClient();

  const { count, error } = await supabase
    .from("public_technicians")
    .select("*", { count: "exact", head: true });

  if (error || count === null) {
    return 0;
  }

  return count;
}
