export type AccountRole = "admin" | "technician" | "client" | null;

export type BlockedAccountRole = "admin" | "client";

export interface TechnicianRowSummary {
  id: string;
  user_id: string | null;
  full_name: string;
  verification_status: "pending" | "approved" | "rejected";
  is_active: boolean;
}

export type ResetPasswordSessionStatus =
  | "valid"
  | "expired"
  | "wrong_role"
  | "unconfirmed"
  | "verification_failed";

export function getBlockedRoleErrorMessage(role: BlockedAccountRole): string {
  if (role === "admin") {
    return "هذا البريد خاص بحساب الإدارة، ولا يمكن استخدامه للدخول كبوابة صنايعي. يرجى تسجيل الخروج واستخدام حساب شخصي آخر.";
  }
  return "هذا البريد مسجل كحساب عميل في الدليل، ولا يمكن استخدامه كحساب صنايعي. يرجى تسجيل الخروج واستخدام بريد أو حساب جوجل آخر.";
}

export interface TechAuthActionState {
  error?: string;
  success?: string;
  redirectTo?: string;
  needsEmailConfirmation?: boolean;
  pendingEmail?: string;
  smtpFallbackSuggested?: boolean;
  fieldValues?: {
    email?: string;
    full_name?: string;
  };
  fieldErrors?: {
    full_name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    captcha?: string;
  };
}
