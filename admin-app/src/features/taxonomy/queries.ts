import { createServerClient } from "@/lib/supabase/server";

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Area {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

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
