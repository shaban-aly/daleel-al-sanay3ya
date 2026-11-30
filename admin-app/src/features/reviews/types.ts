import type { ActionResult } from "@/lib/actions";

export type ReviewStatus = "published" | "hidden";

export type ReviewStatusFilter = "all" | "published" | "hidden";

export type ReviewRatingFilter = "all" | "5" | "4" | "3" | "2" | "1";

export interface AdminReviewItem {
  id: string;
  technician_id: string;
  technician_name: string;
  category_slug: string | null;
  user_id: string;
  reviewer_name: string;
  reviewer_email: string;
  reviewer_is_banned: boolean;
  reviewer_is_deleted: boolean;
  rating: number;
  comment: string | null;
  status: ReviewStatus;
  hidden_reason: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewsStats {
  total: number;
  published: number;
  hidden: number;
}

export interface FetchAdminReviewsParams {
  status?: string;
  rating?: string;
  q?: string;
  page?: number;
  pinnedId?: string;
}

export interface FetchAdminReviewsResult {
  reviews: AdminReviewItem[];
  pinnedReview?: AdminReviewItem | null;
  stats: ReviewsStats;
  totalFiltered: number;
  currentPage: number;
  pageSize: number;
}

export type ReviewActionResult<T = void> = ActionResult<T>;
