import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { AccountRole, BlockedAccountRole, TechnicianRowSummary } from "./types";

export const TECH_AUTH_SUMMARY_FIELDS =
  "id, user_id, full_name, verification_status, is_active";

export interface RoleVerificationResult {
  allowed: boolean;
  role: AccountRole;
  blockedRole: BlockedAccountRole | null;
  verificationFailed: boolean;
}

/**
 * التحقق المغلق (Fail-Closed) من حصرية دور الصنايعي عبر get_my_account_role()
 * يسمح فقط بـ 'technician' أو null (حساب جديد لم يكمل onboarding بعد)، ويرفض 'admin' و 'client'.
 */
export async function verifyTechnicianExclusiveRole(
  supabase: SupabaseClient
): Promise<RoleVerificationResult> {
  try {
    const { data: role, error } = await supabase.rpc("get_my_account_role");
    if (!error) {
      if (role === "admin" || role === "client") {
        return {
          allowed: false,
          role,
          blockedRole: role,
          verificationFailed: false,
        };
      }
      if (role === "technician" || role === null) {
        return {
          allowed: true,
          role,
          blockedRole: null,
          verificationFailed: false,
        };
      }
    }
  } catch {
    // متابعة للتحقق البديل أدناه
  }

  try {
    const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
    if (!adminError && isAdmin === true) {
      return {
        allowed: false,
        role: "admin",
        blockedRole: "admin",
        verificationFailed: false,
      };
    }
  } catch {
    // تعذر التحقق البديل
  }

  return {
    allowed: false,
    role: null,
    blockedRole: null,
    verificationFailed: true,
  };
}

export interface EmailVerificationResult {
  verified: boolean;
  verificationFailed: boolean;
}

/**
 * التحقق من تأكيد البريد الإلكتروني عبر الجلسة ودالة is_email_verified() في قاعدة البيانات
 */
export async function isTechnicianEmailVerified(
  supabase: SupabaseClient,
  emailConfirmedAt?: string | null
): Promise<EmailVerificationResult> {
  if (!emailConfirmedAt) {
    return { verified: false, verificationFailed: false };
  }
  try {
    const { data, error } = await supabase.rpc("is_email_verified");
    if (error) {
      return { verified: false, verificationFailed: true };
    }
    return { verified: data === true, verificationFailed: false };
  } catch {
    return { verified: false, verificationFailed: true };
  }
}

/**
 * جلب ملخص سجل الصنايعي الحالي بأعمدة صريحة فقط (ممنوع SELECT *)
 */
export async function getTechnicianRowSummary(
  supabase: SupabaseClient,
  userId: string
): Promise<{ technician: TechnicianRowSummary | null; error?: string }> {
  const { data, error } = await supabase
    .from("technicians")
    .select(TECH_AUTH_SUMMARY_FIELDS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("[auth/queries] Error reading technician summary:", error.message);
    return { technician: null, error: error.message };
  }

  return { technician: (data as TechnicianRowSummary | null) ?? null };
}

export interface CurrentTechnicianAuthState {
  hasSession: boolean;
  email: string | null;
  emailVerified: boolean;
  blockedRole: BlockedAccountRole | null;
  verificationFailed: boolean;
  technician: TechnicianRowSummary | null;
  lookupError: boolean;
}

/**
 * قراءة حالة المصادقة والدور وملف الصنايعي الحالية على السيرفر بدون تعديل كوكيز
 */
export async function getCurrentTechnicianAuthState(): Promise<CurrentTechnicianAuthState> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        hasSession: false,
        email: null,
        emailVerified: false,
        blockedRole: null,
        verificationFailed: false,
        technician: null,
        lookupError: false,
      };
    }

    const emailCheck = await isTechnicianEmailVerified(
      supabase,
      user.email_confirmed_at
    );

    if (emailCheck.verificationFailed) {
      return {
        hasSession: true,
        email: user.email ?? null,
        emailVerified: false,
        blockedRole: null,
        verificationFailed: true,
        technician: null,
        lookupError: false,
      };
    }

    if (!emailCheck.verified) {
      return {
        hasSession: true,
        email: user.email ?? null,
        emailVerified: false,
        blockedRole: null,
        verificationFailed: false,
        technician: null,
        lookupError: false,
      };
    }

    const roleCheck = await verifyTechnicianExclusiveRole(supabase);
    if (!roleCheck.allowed) {
      return {
        hasSession: true,
        email: user.email ?? null,
        emailVerified: true,
        blockedRole: roleCheck.blockedRole,
        verificationFailed: roleCheck.verificationFailed,
        technician: null,
        lookupError: false,
      };
    }

    const { technician, error: techError } = await getTechnicianRowSummary(
      supabase,
      user.id
    );

    return {
      hasSession: true,
      email: user.email ?? null,
      emailVerified: true,
      blockedRole: null,
      verificationFailed: false,
      technician,
      lookupError: Boolean(techError),
    };
  } catch (err) {
    console.error("[auth/queries] Unexpected auth state error:", err);
    return {
      hasSession: false,
      email: null,
      emailVerified: false,
      blockedRole: null,
      verificationFailed: true,
      technician: null,
      lookupError: true,
    };
  }
}
