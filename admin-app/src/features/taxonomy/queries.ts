import { createServerClient } from "@/lib/supabase/server";
import type { Category, Area } from "./types";

export type { Category, Area };

/**
 * استعلام جدول categories بجميع الحالات، مرتباً حسب sort_order ASC, name ASC
 */
export async function fetchCategories(): Promise<Category[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching categories:", error.message);
    return [];
  }

  return (data as Category[]) || [];
}

/**
 * استعلام جدول areas بجميع الحالات، مرتباً حسب sort_order ASC, name ASC
 */
export async function fetchAreas(): Promise<Area[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("areas")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching areas:", error.message);
    return [];
  }

  return (data as Area[]) || [];
}
