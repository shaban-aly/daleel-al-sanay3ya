import type { ActionResult } from "@/lib/actions";

export type SubscriptionRequestStatus = "pending" | "approved" | "rejected";

export type SubscriptionTabType = "all" | SubscriptionRequestStatus;

export type SubscriptionPlanCode = "1m" | "3m" | "6m" | "1y";

export interface SubscriptionRequestItem {
  id: string;
  technician_id: string;
  user_id: string;
  receipt_path: string;
  note: string | null;
  plan_code: SubscriptionPlanCode | string | null;
  requested_days: number | null;
  expected_amount_egp: number | null;
  status: SubscriptionRequestStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;

  // بيانات الصنايعي المرتبط
  technician_name: string;
  technician_phone: string;
  technician_whatsapp: string;
  category_name: string;
  area_name: string;
  technician_avatar_url: string | null;
  full_avatar_url: string | null;
  subscription_ends_at: string | null;
}

export type SubscriptionActionResult<T = void> = ActionResult<T>;
