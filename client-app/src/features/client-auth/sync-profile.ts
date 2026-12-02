import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  type BlockedAccountRole,
  type ClientAuthProvider,
  type ClientProfile,
  getBlockedRoleErrorMessage,
} from "./types";

export { type BlockedAccountRole, getBlockedRoleErrorMessage };

export const CLIENT_PROFILE_FIELDS =
  "user_id, full_name, email, phone, auth_provider, profile_completed, is_banned, banned_reason, is_deleted, created_at";

const AUTH_GUEST_PATHS = ["/login", "/forgot-password"];
const CONTROL_CHAR_REGEX = /[\x00-\x1f\x7f]/;
const LOCAL_DUMMY_ORIGIN = "https://local.invalid";

function isAuthGuestPath(pathname: string): boolean {
  return AUTH_GUEST_PATHS.some(
    (guestPath) =>
      pathname === guestPath || pathname.startsWith(`${guestPath}/`)
  );
}

function parseSafeRelativeUrl(next?: string | null): URL | null {
  if (!next || typeof next !== "string") return null;
  const trimmed = next.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    CONTROL_CHAR_REGEX.test(trimmed)
  ) {
    return null;
  }

  try {
    const parsed = new URL(trimmed, LOCAL_DUMMY_ORIGIN);
    if (
      parsed.origin !== LOCAL_DUMMY_ORIGIN ||
      parsed.pathname.startsWith("//") ||
      CONTROL_CHAR_REGEX.test(parsed.pathname)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * التحقق من أمان مسار إعادة التوجيه الداخلي لمنع Open Redirect
 */
export function getSafeNextPath(next?: string | null): string {
  const parsed = parseSafeRelativeUrl(next);
  if (!parsed) return "/";
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/**
 * تحديد مسار التوجيه الآمن بعد المصادقة مع منع العودة إلى /login أو /forgot-password
 */
export function resolveSafePostAuthPath(
  next?: string | null,
  fallback = "/account"
): string {
  const parsed = parseSafeRelativeUrl(next);
  if (!parsed) return fallback;
  if (isAuthGuestPath(parsed.pathname)) {
    return fallback;
  }
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

function resolveMetadataFullName(user: User): string | null {
  const rawFullName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const rawName =
    typeof user.user_metadata?.name === "string"
      ? user.user_metadata.name.trim()
      : "";
  const raw = rawFullName || rawName;
  const candidate = raw.slice(0, 80).trim();
  if (candidate.length >= 2 && candidate !== "عميل الدليل") {
    return candidate;
  }
  return null;
}

function resolveDefaultFullName(user: User): string {
  const metadataName = resolveMetadataFullName(user);
  if (metadataName) return metadataName;
  const emailPrefix = user.email ? (user.email.split("@")[0] || "").trim() : "";
  const candidate = emailPrefix.slice(0, 80).trim();
  return candidate.length >= 2 ? candidate : "عميل الدليل";
}

function resolveAuthProvider(user: User): ClientAuthProvider {
  const provider = user.app_metadata?.provider;
  if (provider === "google") return "google";
  return "email";
}

export interface RoleVerificationResult {
  allowed: boolean;
  blockedRole: BlockedAccountRole | null;
  verificationFailed: boolean;
}

/**
 * التحقق المغلق (Fail-Closed) من حصرية دور العميل ومنع الأدوار الإدارية والصنايعية (1 Account = 1 Role).
 * يعتمد على get_my_account_role مع مسار احتياطي عبر is_admin، ويرفض السماح إذا تعذرت الدالتان.
 */
export async function verifyClientExclusiveRole(
  supabase: SupabaseClient
): Promise<RoleVerificationResult> {
  try {
    const { data: role, error } = await supabase.rpc("get_my_account_role");
    if (role === "admin" || role === "technician") {
      return { allowed: false, blockedRole: role, verificationFailed: false };
    }
    if (!error) {
      return { allowed: true, blockedRole: null, verificationFailed: false };
    }
  } catch {
    // متابعة للتحقق البديل في حال عدم توفر دالة get_my_account_role
  }

  try {
    const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
    if (!adminError && isAdmin === true) {
      return { allowed: false, blockedRole: "admin", verificationFailed: false };
    }
  } catch {
    // تعذر التحقق البديل
  }

  return { allowed: false, blockedRole: null, verificationFailed: true };
}

export interface SyncClientProfileResult {
  profile: ClientProfile | null;
  needsCompletion: boolean;
  isBanned: boolean;
  isDeleted: boolean;
  isEmailUnconfirmed: boolean;
  blockedRole?: BlockedAccountRole | null;
  roleVerificationFailed?: boolean;
  profileSyncError?: boolean;
}

/**
 * مزامنة سجل العميل في client_profiles بشكل كسول (Lazy Sync) عند تسجيل الدخول أو تأكيد الجلسة
 * يقرأ الحقل الموجود أو ينشئه إذا لم يوجد، مع احترام قيود تأكيد البريد والحظر والحذف وفصل الأدوار.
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
      blockedRole: null,
    };
  }

  const roleCheck = await verifyClientExclusiveRole(supabase);
  if (!roleCheck.allowed) {
    return {
      profile: null,
      needsCompletion: false,
      isBanned: false,
      isDeleted: false,
      isEmailUnconfirmed: false,
      blockedRole: roleCheck.blockedRole,
      roleVerificationFailed: roleCheck.verificationFailed,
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
      profileSyncError: true,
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
      needsCompletion: false,
      isBanned: false,
      isDeleted: false,
      isEmailUnconfirmed: false,
      profileSyncError: true,
    };
  }

  const metadataFullName = resolveMetadataFullName(user);
  const fullName = metadataFullName ?? resolveDefaultFullName(user);
  const hasValidMetadataName = metadataFullName !== null;
  const authProvider = resolveAuthProvider(user);

  const { data: inserted, error: insertError } = await supabase
    .from("client_profiles")
    .insert({
      user_id: user.id,
      full_name: fullName,
      email,
      auth_provider: authProvider,
      profile_completed: hasValidMetadataName,
    })
    .select(CLIENT_PROFILE_FIELDS)
    .single();

  if (insertError) {
    // في حال تسابق طلبين بالتوازي على إنشاء السجل
    if (insertError.code === "23505") {
      const { data: retryData, error: retryError } = await supabase
        .from("client_profiles")
        .select(CLIENT_PROFILE_FIELDS)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!retryError && retryData) {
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
      needsCompletion: false,
      isBanned: false,
      isDeleted: false,
      isEmailUnconfirmed: false,
      profileSyncError: true,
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
