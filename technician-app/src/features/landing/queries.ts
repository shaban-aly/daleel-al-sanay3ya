import { CACHE_TAGS, cachedQuery } from "@/lib/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { PublicSubscriptionPlan } from "./types";

const fetchPublicSubscriptionPlans = cachedQuery(
  async (): Promise<PublicSubscriptionPlan[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("public_subscription_plans")
      .select("code, name_ar, duration_days, price_egp, sort_order")
      .order("sort_order", { ascending: true });

    if (error) {
      throw new Error(
        `Failed to fetch public subscription plans: ${error.message}`
      );
    }

    return (data ?? []) as PublicSubscriptionPlan[];
  },
  ["landing", "subscription-plans"],
  {
    tags: [CACHE_TAGS.subscriptionPlans],
    revalidate: 3600,
  }
);

/**
 * جلب باقات الاشتراك العامة النشطة للصفحة التعريفية بنظام ISR
 */
export async function getPublicSubscriptionPlans(): Promise<
  PublicSubscriptionPlan[]
> {
  return fetchPublicSubscriptionPlans();
}
