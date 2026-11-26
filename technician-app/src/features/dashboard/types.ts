export type DashboardTab = "overview" | "profile" | "subscription" | "reviews";

export type VerificationStatus = "pending" | "approved" | "rejected";
export type RequestStatus = "pending" | "approved" | "rejected";
export type PlanCode = "1m" | "3m" | "6m" | "1y";

export interface TechnicianCategoryInfo {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
}

export interface TechnicianAreaInfo {
  id: string;
  name: string;
  is_active: boolean;
}

export interface TechnicianProfile {
  id: string;
  user_id: string;
  full_name: string;
  category_id: string;
  area_id: string;
  phone: string;
  whatsapp: string;
  bio: string | null;
  avatar_url: string | null;
  id_card_path: string | null;
  verification_status: VerificationStatus;
  rejection_reason: string | null;
  subscription_ends_at: string | null;
  is_active: boolean;
  is_verified: boolean;
  avg_rating: number;
  reviews_count: number;
  created_at: string;
  category: TechnicianCategoryInfo | null;
  area: TechnicianAreaInfo | null;
}

export interface DashboardCategoryOption {
  id: string;
  name: string;
  slug: string;
  technician_title: string | null;
  sort_order: number;
}

export interface DashboardAreaOption {
  id: string;
  name: string;
}

export interface SubscriptionPlan {
  code: PlanCode;
  name_ar: string;
  duration_days: number;
  price_egp: number;
  is_active: boolean;
  sort_order: number;
}

export interface SubscriptionRequestItem {
  id: string;
  plan_code: PlanCode | null;
  requested_days: number | null;
  expected_amount_egp: number | null;
  status: RequestStatus;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export interface DailyStatRow {
  stat_date: string;
  views_count: number;
  call_clicks: number;
  whatsapp_clicks: number;
}

export interface EngagementSummary {
  views30d: number;
  calls30d: number;
  whatsapp30d: number;
  total30d: number;
}

export interface PublicReviewItem {
  id: string;
  technician_id: string;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface VisibilityCondition {
  key: "verification" | "account" | "subscription" | "category" | "area";
  label: string;
  passed: boolean;
  detail: string;
}

export interface VisibilitySummary {
  isPubliclyVisible: boolean;
  daysRemaining: number | null;
  isExpiringSoon: boolean;
  conditions: VisibilityCondition[];
  headline: string;
  description: string;
  actionTab?: DashboardTab;
  actionLabel?: string;
}

export interface DashboardData {
  profile: TechnicianProfile;
  categories: DashboardCategoryOption[];
  areas: DashboardAreaOption[];
  plans: SubscriptionPlan[];
  requests: SubscriptionRequestItem[];
  hasPendingRequest: boolean;
  engagement: EngagementSummary;
  reviews: PublicReviewItem[];
  visibility: VisibilitySummary;
}

export interface ProfileUpdateActionState {
  error?: string;
  success?: string;
  fieldErrors?: {
    fullName?: string;
    categoryId?: string;
    areaId?: string;
    phone?: string;
    whatsapp?: string;
    bio?: string;
    avatar?: string;
  };
}

export interface ReuploadIdCardActionState {
  error?: string;
  success?: string;
}

export interface RenewalRequestActionState {
  error?: string;
  success?: string;
  fieldErrors?: {
    planCode?: string;
    receipt?: string;
    note?: string;
  };
}
