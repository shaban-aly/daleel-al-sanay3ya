export interface PublicReview {
  id: string;
  technician_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
  reviewer_name: string;
}

export interface RatingBreakdownRow {
  rating: number;
  review_count: number;
}

export interface OwnReview {
  id: string;
  technician_id: string;
  rating: number;
  comment: string | null;
  status: "published" | "hidden";
  hidden_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewActionResult {
  error?: string;
  success?: string;
  code?: "UNAUTHENTICATED" | "INCOMPLETE_PROFILE" | "RESTRICTED" | "VALIDATION";
  review?: OwnReview;
}
