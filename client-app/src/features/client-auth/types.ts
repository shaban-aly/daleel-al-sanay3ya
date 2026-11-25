export type ClientAuthProvider = "email" | "google";

export interface ClientProfile {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  auth_provider: ClientAuthProvider;
  profile_completed: boolean;
  is_banned: boolean;
  banned_reason: string | null;
  is_deleted: boolean;
  created_at: string;
}

export interface ClientReviewSummary {
  id: string;
  technician_id: string;
  technician_name: string;
  technician_category: string;
  technician_category_slug: string | null;
  rating: number;
  comment: string | null;
  status: "published" | "hidden";
  hidden_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientAuthActionState {
  error?: string;
  success?: string;
  needsEmailConfirmation?: boolean;
  pendingEmail?: string;
  fieldErrors?: {
    full_name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    phone?: string;
  };
}
