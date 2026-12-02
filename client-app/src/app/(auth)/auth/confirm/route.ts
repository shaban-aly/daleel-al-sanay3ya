import {
  type AuthError,
  type EmailOtpType,
  type User,
} from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveSafeOrigin } from "@/features/client-auth/action-helpers";
import {
  resolveSafePostAuthPath,
  syncClientProfile,
} from "@/features/client-auth/sync-profile";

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
  const safeNext = resolveSafePostAuthPath(searchParams.get("next"));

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
    return NextResponse.redirect(`${origin}/login?error=invalid_link`);
  }

  if (authError || !verifiedUser) {
    return NextResponse.redirect(`${origin}/login?error=invalid_link`);
  }

  if (!verifiedUser.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(`${origin}/login?error=unconfirmed`);
  }

  try {
    const { error: intentError } = await supabase.rpc("stamp_portal_intent", {
      p_portal: "client",
    });
    if (intentError) {
      console.warn("stamp_portal_intent warning (confirm):", intentError.message);
    }
  } catch (err) {
    console.warn("stamp_portal_intent unexpected warning (confirm):", err);
  }

  const {
    needsCompletion,
    isBanned,
    isDeleted,
    isEmailUnconfirmed,
    blockedRole,
    roleVerificationFailed,
    profileSyncError,
  } = await syncClientProfile(supabase, verifiedUser);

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

  if (
    typeParam === "recovery" ||
    safeNext === "/reset-password" ||
    safeNext.startsWith("/reset-password?")
  ) {
    return NextResponse.redirect(`${origin}/reset-password`);
  }

  if (needsCompletion) {
    return NextResponse.redirect(
      `${origin}/complete-profile?next=${encodeURIComponent(safeNext)}`
    );
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
