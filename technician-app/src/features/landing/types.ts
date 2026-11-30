export type PublicPlanCode = "1m" | "3m" | "6m" | "1y";

export interface PublicSubscriptionPlan {
  code: PublicPlanCode;
  name_ar: string;
  duration_days: number;
  price_egp: number;
  sort_order: number;
}
