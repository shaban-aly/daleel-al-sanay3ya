import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  getTechnicianRowSummary,
  isTechnicianEmailVerified,
  verifyTechnicianExclusiveRole,
} from "./queries";
import type { BlockedAccountRole, TechnicianRowSummary } from "./types";

export type VerifiedTechAuthGuardResult =
  | {
      ok: true;
      supabase: SupabaseClient;
      user: User;
    }
  | {
      ok: false;
      status: "role_conflict";
      blockedRole: BlockedAccountRole;
      email: string;
      supabase: SupabaseClient;
      user: User;
    }
  | {
      ok: false;
      status: "verification_failed";
      supabase: SupabaseClient;
      user: User;
    };

export type OnboardedTechnicianGuardResult =
  | {
      ok: true;
      supabase: SupabaseClient;
      user: User;
      technician: TechnicianRowSummary;
    }
  | Exclude<VerifiedTechAuthGuardResult, { ok: true }>;

export type UnboardedTechnicianGuardResult = VerifiedTechAuthGuardResult;

/**
 * حارس الخادم الموحد للتحقق من الجلسة وتوثيق البريد وحصرية دور الصنايعي (1 Account = 1 Role).
 * يعيد توجيه غير المسجلين إلى /login، وغير المؤكد بريدهم إلى /login?error=unconfirmed،
 * ويرجع حالة role_conflict عند دخول حساب admin أو client لعرض RoleConflictCard.
 */
export async function requireVerifiedTechnicianAuth(): Promise<VerifiedTechAuthGuardResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const emailVerified = await isTechnicianEmailVerified(
    supabase,
    user.email_confirmed_at
  );
  if (!emailVerified) {
    redirect("/login?error=unconfirmed");
  }

  const roleCheck = await verifyTechnicianExclusiveRole(supabase);
  if (roleCheck.blockedRole) {
    return {
      ok: false,
      status: "role_conflict",
      blockedRole: roleCheck.blockedRole,
      email: user.email ?? "",
      supabase,
      user,
    };
  }

  if (!roleCheck.allowed) {
    return {
      ok: false,
      status: "verification_failed",
      supabase,
      user,
    };
  }

  return { ok: true, supabase, user };
}

/**
 * حارس صفحات لوحة التحكم (/dashboard): يتطلب وجود سجل في technicians وإلا يوجه إلى /onboarding.
 */
export async function requireOnboardedTechnician(): Promise<OnboardedTechnicianGuardResult> {
  const authResult = await requireVerifiedTechnicianAuth();
  if (!authResult.ok) {
    return authResult;
  }

  const { technician, error } = await getTechnicianRowSummary(
    authResult.supabase,
    authResult.user.id
  );

  if (error) {
    return {
      ok: false,
      status: "verification_failed",
      supabase: authResult.supabase,
      user: authResult.user,
    };
  }

  if (!technician) {
    redirect("/onboarding");
  }

  return {
    ok: true,
    supabase: authResult.supabase,
    user: authResult.user,
    technician,
  };
}

/**
 * حارس صفحة التسجيل (/onboarding): إذا كان لدى الصنايعي سجل بالفعل يوجه إلى /dashboard.
 */
export async function requireUnboardedTechnician(): Promise<UnboardedTechnicianGuardResult> {
  const authResult = await requireVerifiedTechnicianAuth();
  if (!authResult.ok) {
    return authResult;
  }

  const { technician, error } = await getTechnicianRowSummary(
    authResult.supabase,
    authResult.user.id
  );

  if (error) {
    return {
      ok: false,
      status: "verification_failed",
      supabase: authResult.supabase,
      user: authResult.user,
    };
  }

  if (technician) {
    redirect("/dashboard");
  }

  return authResult;
}
