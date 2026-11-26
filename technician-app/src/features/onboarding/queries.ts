import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  OnboardingAreaOption,
  OnboardingCategoryOption,
  OnboardingFormOptions,
} from "./types";

const ONBOARDING_CATEGORY_FIELDS =
  "id, name, slug, technician_title, sort_order";
const ONBOARDING_AREA_FIELDS = "id, name";

/**
 * جلب المهن والمناطق النشطة مرتبة بشكل حتمي لنموذج إكمال البيانات
 */
export async function getOnboardingFormOptions(
  supabase: SupabaseClient
): Promise<OnboardingFormOptions> {
  const [categoriesResult, areasResult] = await Promise.all([
    supabase
      .from("categories")
      .select(ONBOARDING_CATEGORY_FIELDS)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("areas")
      .select(ONBOARDING_AREA_FIELDS)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  if (categoriesResult.error) {
    console.error(
      "[onboarding/queries] Failed loading categories:",
      categoriesResult.error.message
    );
  }
  if (areasResult.error) {
    console.error(
      "[onboarding/queries] Failed loading areas:",
      areasResult.error.message
    );
  }

  return {
    categories: (categoriesResult.data as OnboardingCategoryOption[] | null) ?? [],
    areas: (areasResult.data as OnboardingAreaOption[] | null) ?? [],
  };
}
