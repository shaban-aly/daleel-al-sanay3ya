import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveSafeOrigin } from "@/features/client-auth/action-helpers";
import {
  resolveSafePostAuthPath,
  syncClientProfile,
} from "@/features/client-auth/sync-profile";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = await resolveSafeOrigin(request);
  const code = searchParams.get("code");
  const safeNext = resolveSafePostAuthPath(searchParams.get("next"));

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

  try {
    const { error: intentError } = await supabase.rpc("stamp_portal_intent", {
      p_portal: "client",
    });
    if (intentError) {
      console.warn("stamp_portal_intent warning (callback):", intentError.message);
    }
  } catch (err) {
    console.warn("stamp_portal_intent unexpected warning (callback):", err);
  }

  const {
    needsCompletion,
    isBanned,
    isDeleted,
    isEmailUnconfirmed,
    blockedRole,
    roleVerificationFailed,
    profileSyncError,
  } = await syncClientProfile(supabase, data.user);

  if (blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(
      `${origin}/login?error=wrong_role_${blockedRole}`
    );
  }

  if (roleVerificationFailed || profileSyncError) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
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
