import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  redirectNoStore,
  resolveSafeOrigin,
  resolveSafePostAuthPath,
} from "@/features/auth/action-helpers";
import {
  getTechnicianRowSummary,
  isTechnicianEmailVerified,
  verifyTechnicianExclusiveRole,
} from "@/features/auth/queries";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = await resolveSafeOrigin(request);
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next");

  if (!code) {
    return redirectNoStore(`${origin}/login?error=auth_failed`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return redirectNoStore(`${origin}/login?error=auth_failed`);
  }

  const emailCheck = await isTechnicianEmailVerified(
    supabase,
    data.user.email_confirmed_at
  );
  if (emailCheck.verificationFailed) {
    return redirectNoStore(`${origin}/login?error=auth_failed`);
  }
  if (!emailCheck.verified) {
    await supabase.auth.signOut({ scope: "local" });
    return redirectNoStore(`${origin}/login?error=unconfirmed`);
  }

  const roleCheck = await verifyTechnicianExclusiveRole(supabase);
  if (roleCheck.blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return redirectNoStore(
      `${origin}/login?error=wrong_role_${roleCheck.blockedRole}`
    );
  }

  if (!roleCheck.allowed) {
    return redirectNoStore(`${origin}/login?error=auth_failed`);
  }

  const { technician, error: techError } = await getTechnicianRowSummary(
    supabase,
    data.user.id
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
        "[auth/callback] Failed to stamp portal intent:",
        intentError.message
      );
    }
    return redirectNoStore(`${origin}/onboarding`);
  }

  const targetPath = resolveSafePostAuthPath(requestedNext, "/dashboard");
  return redirectNoStore(`${origin}${targetPath}`);
}
