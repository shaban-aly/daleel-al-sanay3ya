import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  CLIENT_PROFILE_FIELDS,
  syncClientProfile,
  verifyClientExclusiveRole,
} from "./sync-profile";
import type { BlockedAccountRole, ClientProfile } from "./types";

export interface RequireVerifiedClientOptions {
  syncIfMissing?: boolean;
  requireCompletedProfile?: boolean;
}

export type VerifiedClientGuardResult =
  | {
      ok: true;
      supabase: SupabaseClient;
      user: User;
      profile: ClientProfile;
    }
  | {
      ok: false;
      status: "unauthenticated";
      supabase: SupabaseClient;
    }
  | {
      ok: false;
      status: "unconfirmed";
      supabase: SupabaseClient;
      user: User;
    }
  | {
      ok: false;
      status: "blocked_role";
      supabase: SupabaseClient;
      blockedRole: BlockedAccountRole;
    }
  | {
      ok: false;
      status: "verification_failed";
      supabase: SupabaseClient;
    }
  | {
      ok: false;
      status: "profile_sync_error";
      supabase: SupabaseClient;
    }
  | {
      ok: false;
      status: "banned_or_deleted";
      supabase: SupabaseClient;
      isBanned: boolean;
      isDeleted: boolean;
      bannedReason: string | null;
    }
  | {
      ok: false;
      status: "incomplete_profile";
      supabase: SupabaseClient;
      user: User;
      profile: ClientProfile;
    };

/**
 * حارس خادم موحد للتحقق من جلسة العميل المؤكدة وحصرية الدور (1 Account = 1 Role)
 * وحالة الحظر/الحذف واكتمال الملف الشخصي قبل تنفيذ Server Actions.
 */
export async function requireVerifiedClient(
  options: RequireVerifiedClientOptions = {}
): Promise<VerifiedClientGuardResult> {
  const { syncIfMissing = true, requireCompletedProfile = false } = options;

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false, status: "unauthenticated", supabase };
  }

  if (!user.email_confirmed_at) {
    return { ok: false, status: "unconfirmed", supabase, user };
  }

  let profile: ClientProfile | null = null;

  if (syncIfMissing) {
    const syncRes = await syncClientProfile(supabase, user);
    if (syncRes.blockedRole) {
      return {
        ok: false,
        status: "blocked_role",
        supabase,
        blockedRole: syncRes.blockedRole,
      };
    }
    if (syncRes.roleVerificationFailed) {
      return { ok: false, status: "verification_failed", supabase };
    }
    if (syncRes.profileSyncError || !syncRes.profile) {
      return { ok: false, status: "profile_sync_error", supabase };
    }
    profile = syncRes.profile;
  } else {
    const roleCheck = await verifyClientExclusiveRole(supabase);
    if (roleCheck.blockedRole) {
      return {
        ok: false,
        status: "blocked_role",
        supabase,
        blockedRole: roleCheck.blockedRole,
      };
    }
    if (!roleCheck.allowed) {
      return { ok: false, status: "verification_failed", supabase };
    }

    const { data: existing, error: selectError } = await supabase
      .from("client_profiles")
      .select(CLIENT_PROFILE_FIELDS)
      .eq("user_id", user.id)
      .maybeSingle();

    if (selectError || !existing) {
      if (selectError) {
        console.error("Error reading client profile:", selectError);
      }
      return { ok: false, status: "profile_sync_error", supabase };
    }

    profile = existing as ClientProfile;
  }

  if (profile.is_banned || profile.is_deleted) {
    return {
      ok: false,
      status: "banned_or_deleted",
      supabase,
      isBanned: profile.is_banned,
      isDeleted: profile.is_deleted,
      bannedReason: profile.banned_reason,
    };
  }

  if (requireCompletedProfile && !profile.profile_completed) {
    return {
      ok: false,
      status: "incomplete_profile",
      supabase,
      user,
      profile,
    };
  }

  return { ok: true, supabase, user, profile };
}
