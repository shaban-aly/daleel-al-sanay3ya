import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  resolveSafeOrigin,
  resolveSafePostAuthPath,
} from "@/features/auth/action-helpers";
import {
  getTechnicianRowSummary,
  isTechnicianEmailVerified,
  verifyTechnicianExclusiveRole,
} from "@/features/auth/queries";

function redirectNoStore(url: string): NextResponse {
  const response = NextResponse.redirect(url);
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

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

  const emailVerified = await isTechnicianEmailVerified(
    supabase,
    data.user.email_confirmed_at
  );
  if (!emailVerified) {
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
    await supabase.auth.signOut({ scope: "local" });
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
    return redirectNoStore(`${origin}/onboarding`);
  }

  const targetPath = resolveSafePostAuthPath(requestedNext, "/dashboard");
  return redirectNoStore(`${origin}${targetPath}`);
}
