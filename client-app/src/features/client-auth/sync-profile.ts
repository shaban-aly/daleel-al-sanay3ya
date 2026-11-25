import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { ClientAuthProvider, ClientProfile } from "./types";

export const CLIENT_PROFILE_FIELDS =
  "user_id, full_name, email, phone, auth_provider, profile_completed, is_banned, banned_reason, is_deleted, created_at";

const AUTH_GUEST_PATHS = ["/login", "/forgot-password"];

function isAuthGuestPath(path: string): boolean {
  return AUTH_GUEST_PATHS.some(
    (guestPath) =>
      path === guestPath ||
      path.startsWith(`${guestPath}/`) ||
      path.startsWith(`${guestPath}?`)
  );
}

/**
 * التحقق من أمان مسار إعادة التوجيه الداخلي لمنع Open Redirect
 */
export function getSafeNextPath(next?: string | null): string {
  if (!next || typeof next !== "string") return "/";
  const trimmed = next.trim();
  if (/^\/[^/\\]/.test(trimmed)) {
    return trimmed;
  }
  return "/";
}

/**
 * تحديد مسار التوجيه الآمن بعد المصادقة مع منع العودة إلى /login أو /forgot-password
 */
export function resolveSafePostAuthPath(
  next?: string | null,
  fallback = "/account"
): string {
  if (!next || typeof next !== "string") return fallback;
  const trimmed = next.trim();
  if (!trimmed || !/^\/([^/\\]|$)/.test(trimmed)) {
    return fallback;
  }
  const safe = getSafeNextPath(trimmed);
  if (trimmed !== "/" && safe === "/") {
    return fallback;
  }
  if (isAuthGuestPath(safe)) {
    return fallback;
  }
  return safe;
}

function resolveDefaultFullName(user: User): string {
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === "string"
      ? user.user_metadata.name
      : "";
  const emailPrefix = user.email ? user.email.split("@")[0] || "" : "";
  const candidate = (metaName || emailPrefix).trim().slice(0, 80);
  return candidate.length >= 2 ? candidate : "عميل الدليل";
}

function resolveAuthProvider(user: User): ClientAuthProvider {
  const provider = user.app_metadata?.provider;
  if (provider === "google") return "google";
  return "email";
}

export interface SyncClientProfileResult {
  profile: ClientProfile | null;
  needsCompletion: boolean;
  isBanned: boolean;
  isDeleted: boolean;
  isEmailUnconfirmed: boolean;
}

/**
 * مزامنة سجل العميل في client_profiles بشكل كسول (Lazy Sync) عند تسجيل الدخول أو تأكيد الجلسة
 * يقرأ الحقل الموجود أو ينشئه إذا لم يوجد، مع احترام قيود تأكيد البريد والحظر والحذف.
 */
export async function syncClientProfile(
  supabase: SupabaseClient,
  user: User
): Promise<SyncClientProfileResult> {
  if (!user.email_confirmed_at) {
    return {
      profile: null,
      needsCompletion: false,
      isBanned: false,
      isDeleted: false,
      isEmailUnconfirmed: true,
    };
  }

  const { data: existing, error: selectError } = await supabase
    .from("client_profiles")
    .select(CLIENT_PROFILE_FIELDS)
    .eq("user_id", user.id)
    .maybeSingle();

  if (selectError) {
    console.error("Error reading client profile:", selectError);
    return {
      profile: null,
      needsCompletion: false,
      isBanned: false,
      isDeleted: false,
      isEmailUnconfirmed: false,
    };
  }

  if (existing) {
    const profile = existing as ClientProfile;
    return {
      profile,
      needsCompletion: !profile.profile_completed,
      isBanned: profile.is_banned,
      isDeleted: profile.is_deleted,
      isEmailUnconfirmed: false,
    };
  }

  const email = (user.email || "").trim();
  if (email.length < 5) {
    console.error("Cannot create client_profiles row without valid email");
    return {
      profile: null,
      needsCompletion: true,
      isBanned: false,
      isDeleted: false,
      isEmailUnconfirmed: false,
    };
  }

  const fullName = resolveDefaultFullName(user);
  const authProvider = resolveAuthProvider(user);

  const { data: inserted, error: insertError } = await supabase
    .from("client_profiles")
    .insert({
      user_id: user.id,
      full_name: fullName,
      email,
      auth_provider: authProvider,
      profile_completed: false,
    })
    .select(CLIENT_PROFILE_FIELDS)
    .single();

  if (insertError) {
    // في حال تسابق طلبين بالتوازي على إنشاء السجل
    if (insertError.code === "23505") {
      const { data: retryData } = await supabase
        .from("client_profiles")
        .select(CLIENT_PROFILE_FIELDS)
        .eq("user_id", user.id)
        .maybeSingle();

      if (retryData) {
        const profile = retryData as ClientProfile;
        return {
          profile,
          needsCompletion: !profile.profile_completed,
          isBanned: profile.is_banned,
          isDeleted: profile.is_deleted,
          isEmailUnconfirmed: false,
        };
      }
    }

    console.error("Error inserting client profile:", insertError);
    return {
      profile: null,
      needsCompletion: true,
      isBanned: false,
      isDeleted: false,
      isEmailUnconfirmed: false,
    };
  }

  const profile = inserted as ClientProfile;
  return {
    profile,
    needsCompletion: !profile.profile_completed,
    isBanned: profile.is_banned,
    isDeleted: profile.is_deleted,
    isEmailUnconfirmed: false,
  };
}
