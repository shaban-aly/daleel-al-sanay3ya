import {
  type AuthError,
  type EmailOtpType,
  type User,
} from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getSafeNextPath,
  redirectNoStore,
  resolveSafeOrigin,
  resolveSafePostAuthPath,
} from "@/features/auth/action-helpers";
import {
  getTechnicianRowSummary,
  isTechnicianEmailVerified,
  verifyTechnicianExclusiveRole,
} from "@/features/auth/queries";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = await resolveSafeOrigin(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type");
  const safeNext = getSafeNextPath(searchParams.get("next"));

  const supabase = await createClient();
  let verifiedUser: User | null = null;
  let authError: AuthError | null = null;

  if (code && !tokenHash) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    verifiedUser = data.user;
    authError = error;
  } else if (
    tokenHash &&
    typeParam &&
    ALLOWED_OTP_TYPES.has(typeParam as EmailOtpType)
  ) {
    const { data, error } = await supabase.auth.verifyOtp({
      type: typeParam as EmailOtpType,
      token_hash: tokenHash,
    });
    verifiedUser = data.user;
    authError = error;
  } else {
    return redirectNoStore(`${origin}/login?error=invalid_link`);
  }

  if (authError || !verifiedUser) {
    return redirectNoStore(`${origin}/login?error=invalid_link`);
  }

  const isRecoveryFlow =
    typeParam === "recovery" ||
    safeNext === "/reset-password" ||
    safeNext.startsWith("/reset-password?");

  const emailCheck = await isTechnicianEmailVerified(
    supabase,
    verifiedUser.email_confirmed_at
  );
  if (!emailCheck.verificationFailed && !emailCheck.verified) {
    await supabase.auth.signOut({ scope: "local" });
    return redirectNoStore(`${origin}/login?error=unconfirmed`);
  }

  if (emailCheck.verificationFailed) {
    if (isRecoveryFlow) {
      return redirectNoStore(`${origin}/reset-password`);
    }
    return redirectNoStore(`${origin}/login?error=auth_failed`);
  }

  const roleCheck = await verifyTechnicianExclusiveRole(supabase);
  if (roleCheck.blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return redirectNoStore(
      `${origin}/login?error=wrong_role_${roleCheck.blockedRole}`
    );
  }

  if (roleCheck.verificationFailed || !roleCheck.allowed) {
    if (isRecoveryFlow) {
      return redirectNoStore(`${origin}/reset-password`);
    }
    return redirectNoStore(`${origin}/login?error=auth_failed`);
  }

  if (isRecoveryFlow) {
    return redirectNoStore(`${origin}/reset-password`);
  }

  const { technician, error: techError } = await getTechnicianRowSummary(
    supabase,
    verifiedUser.id
  );
  if (techError) {
    return redirectNoStore(`${origin}/login?error=auth_failed`);
  }

  if (!technician) {
    const { error: intentError } = await supabase.rpc("stamp_portal_intent", {
      p_portal: "technician",
    });
    if (intentError) {
      console.warn(
        "[auth/confirm] Failed to stamp portal intent:",
        intentError.message
      );
    }
    return redirectNoStore(`${origin}/onboarding`);
  }

  const targetPath = resolveSafePostAuthPath(safeNext, "/dashboard");
  return redirectNoStore(`${origin}${targetPath}`);
}
