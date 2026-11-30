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

export type BlockedAccountRole = "admin" | "technician";

export type ResetPasswordSessionStatus =
  | "valid"
  | "expired"
  | "banned"
  | "deleted"
  | "wrong_role"
  | "unconfirmed"
  | "verification_failed";

export function getBlockedRoleErrorMessage(role: BlockedAccountRole): string {
  if (role === "admin") {
    return "هذا البريد خاص بحساب الإدارة، ولا يمكن استخدامه للدخول كعميل. يرجى استخدام بريد شخصي آخر.";
  }
  return "هذا البريد مسجل كحساب صنايعي، ولا يمكن استخدامه كحساب عميل. للدخول لحسابك توجّه لبوابة الصنايعية أو استخدم بريداً آخر.";
}

export interface ClientAuthActionState {
  error?: string;
  success?: string;
  redirectTo?: string;
  needsEmailConfirmation?: boolean;
  pendingEmail?: string;
  fieldValues?: {
    full_name?: string;
    email?: string;
    phone?: string;
  };
  fieldErrors?: {
    full_name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    phone?: string;
    captcha?: string;
  };
}
