import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSafeNextPath, syncClientProfile } from "@/features/client-auth/sync-profile";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = getSafeNextPath(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  if (!data.user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(`${origin}/login?error=unconfirmed`);
  }

  const {
    needsCompletion,
    isBanned,
    isDeleted,
    isEmailUnconfirmed,
    blockedRole,
  } = await syncClientProfile(supabase, data.user);

  if (blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(
      `${origin}/login?error=wrong_role_${blockedRole}`
    );
  }

  if (isEmailUnconfirmed) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(`${origin}/login?error=unconfirmed`);
  }

  if (isBanned || isDeleted) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(`${origin}/login?error=restricted`);
  }

  if (needsCompletion) {
    return NextResponse.redirect(
      `${origin}/complete-profile?next=${encodeURIComponent(safeNext)}`
    );
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
