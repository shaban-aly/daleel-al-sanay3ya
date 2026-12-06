import type { ActionResult } from "@/lib/actions";

export type VerificationStatus = "pending" | "approved" | "rejected";

export type SubscriptionStatusFilter =
  | "all"
  | "active"
  | "expiring"
  | "expired"
  | "none";

export type TechnicianActionResult<T = void> = ActionResult<T>;

export interface TechnicianListItem {
  id: string;
  user_id: string | null;
  full_name: string;
  category_id: string;
  category_name: string;
  category_slug: string | null;
  category_sort_order: number;
  area_id: string;
  area_name: string;
  area_slug: string | null;
  phone: string;
  whatsapp: string;
  bio: string | null;
  avatar_url: string | null;
  full_avatar_url: string | null;
  id_card_path: string | null;
  verification_status: VerificationStatus;
  is_verified: boolean;
  bypass_contact_override: boolean;
  rejection_reason: string | null;
  subscription_ends_at: string | null;
  last_expiry_reminder_at: string | null;
  has_pending_receipt: boolean;
  is_active: boolean;
  avg_rating: number;
  reviews_count: number;
  views_30d: number;
  contact_clicks_30d: number;
  total_views: number;
  total_contact_clicks: number;
  created_at: string;
  updated_at: string;
  days_remaining: number | null;
  is_subscription_active: boolean;
}

export interface CreateAdminTechnicianInput {
  fullName: string;
  categoryId: string;
  areaId: string;
  phone: string;
  whatsapp: string;
  bio?: string;
  avatarUrl?: string;
  subscriptionDays?: number;
}

export interface UpdateAdminTechnicianInput {
  id: string;
  fullName: string;
  categoryId: string;
  areaId: string;
  phone: string;
  whatsapp: string;
  bio?: string | null;
  avatarUrl?: string | null;
}
