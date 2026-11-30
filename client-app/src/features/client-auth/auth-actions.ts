"use server";

import { revalidatePath } from "next/cache";
import { getTurnstileSiteKey } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { mapAuthErrorMessage, resolveSafeOrigin } from "./action-helpers";
import {
  EMAIL_FORMAT_REGEX,
  validateClientEmailDomain,
} from "./email-validation";
import { getSafeNextPath, syncClientProfile } from "./sync-profile";
import {
  getBlockedRoleErrorMessage,
  type ClientAuthActionState,
} from "./types";

const GENERIC_SIGNUP_SUCCESS =
  "تم إرسال رسالة تأكيد إلى بريدك الإلكتروني إذا لم يكن مسجلاً من قبل. يرجى فحص صندوق الوارد أو الرسائل غير المرغوب فيها.";

function revalidateClientAuthPaths(safeNext: string) {
  revalidatePath("/login");
  revalidatePath("/complete-profile");
  revalidatePath("/account");
  const nextPathname = safeNext.split(/[?#]/)[0];
  if (
    nextPathname &&
    nextPathname.startsWith("/") &&
    nextPathname !== "/login" &&
    nextPathname !== "/complete-profile" &&
    nextPathname !== "/account"
  ) {
    revalidatePath(nextPathname);
  }
}

export async function signInWithPasswordAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const safeNext = getSafeNextPath(String(formData.get("next") || "/"));
  const captchaToken = String(formData.get("captchaToken") || "").trim();

  if (!email || email.length > 254 || !EMAIL_FORMAT_REGEX.test(email)) {
    return {
      fieldValues: { email },
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }
  if (!password) {
    return {
      fieldValues: { email },
      fieldErrors: { password: "يرجى إدخال كلمة المرور." },
    };
  }
  if (getTurnstileSiteKey() && !captchaToken) {
    return {
      fieldValues: { email },
      fieldErrors: { captcha: "يرجى إتمام التحقق الأمني أولاً." },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
    ...(captchaToken ? { options: { captchaToken } } : {}),
  });

  if (error || !data.user) {
    const rawMsg = error?.message || "";
    if (rawMsg.toLowerCase().includes("email not confirmed")) {
      return {
        error: "يرجى تأكيد بريدك الإلكتروني أولاً من الرابط المرسل إليك.",
        needsEmailConfirmation: true,
        pendingEmail: email,
        fieldValues: { email },
      };
    }
    return {
      error: mapAuthErrorMessage(rawMsg),
      fieldValues: { email },
    };
  }

  if (!data.user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: "يرجى تأكيد بريدك الإلكتروني أولاً من الرابط المرسل إليك.",
      needsEmailConfirmation: true,
      pendingEmail: email,
      fieldValues: { email },
    };
  }

  const {
    needsCompletion,
    isBanned,
    isDeleted,
    blockedRole,
    roleVerificationFailed,
    profileSyncError,
  } = await syncClientProfile(supabase, data.user);

  if (blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: getBlockedRoleErrorMessage(blockedRole),
      fieldValues: { email },
    };
  }

  if (roleVerificationFailed || profileSyncError) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
      fieldValues: { email },
    };
  }

  if (isBanned || isDeleted) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: isDeleted
        ? "تم حذف هذا الحساب ولا يمكن استخدامه."
        : "تم تقييد هذا الحساب من قِبل الإدارة ولا يمكن تسجيل الدخول.",
      fieldValues: { email },
    };
  }

  revalidateClientAuthPaths(safeNext);

  if (needsCompletion) {
    return {
      success: "تم تسجيل الدخول بنجاح، جاري تحويلك لاستكمال بياناتك...",
      redirectTo: `/complete-profile?next=${encodeURIComponent(safeNext)}`,
    };
  }

  return {
    success: "تم تسجيل الدخول بنجاح، جاري التحويل...",
    redirectTo: safeNext,
  };
}

export async function signUpWithPasswordAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const safeNext = getSafeNextPath(String(formData.get("next") || "/"));
  const captchaToken = String(formData.get("captchaToken") || "").trim();

  if (fullName.length < 2 || fullName.length > 80) {
    return {
      fieldValues: { full_name: fullName, email },
      fieldErrors: {
        full_name: "الاسم الكامل يجب أن يكون بين حرفين و80 حرفاً.",
      },
    };
  }
  if (!email || email.length > 254 || !EMAIL_FORMAT_REGEX.test(email)) {
    return {
      fieldValues: { full_name: fullName, email },
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }
  if (password.length < 6) {
    return {
      fieldValues: { full_name: fullName, email },
      fieldErrors: { password: "كلمة المرور يجب أن تكون 6 أحرف على الأقل." },
    };
  }

  const emailValidation = validateClientEmailDomain(email);
  if (!emailValidation.valid) {
    return {
      fieldValues: { full_name: fullName, email },
      fieldErrors: {
        email: emailValidation.reason || "يرجى إدخال بريد إلكتروني صحيح.",
      },
    };
  }

  if (getTurnstileSiteKey() && !captchaToken) {
    return {
      fieldValues: { full_name: fullName, email },
      fieldErrors: { captcha: "يرجى إتمام التحقق الأمني أولاً." },
    };
  }

  const origin = await resolveSafeOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, account_type: "client" },
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(safeNext)}`,
      ...(captchaToken ? { captchaToken } : {}),
    },
  });

  if (error) {
    return {
      error: mapAuthErrorMessage(error.message),
      fieldValues: { full_name: fullName, email },
    };
  }

  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return {
      success: GENERIC_SIGNUP_SUCCESS,
      needsEmailConfirmation: true,
      pendingEmail: email,
    };
  }

  if (data.session && data.user) {
    if (!data.user.email_confirmed_at) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        success: GENERIC_SIGNUP_SUCCESS,
        needsEmailConfirmation: true,
        pendingEmail: email,
      };
    }

    const {
      needsCompletion,
      isBanned,
      isDeleted,
      blockedRole,
      roleVerificationFailed,
      profileSyncError,
    } = await syncClientProfile(supabase, data.user);

    if (blockedRole) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        error: getBlockedRoleErrorMessage(blockedRole),
        fieldValues: { full_name: fullName, email },
      };
    }

    if (roleVerificationFailed || profileSyncError) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
        fieldValues: { full_name: fullName, email },
      };
    }

    if (isBanned || isDeleted) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        error: "هذا الحساب مقيد ولا يمكن استخدامه.",
        fieldValues: { full_name: fullName, email },
      };
    }

    revalidateClientAuthPaths(safeNext);

    if (needsCompletion) {
      return {
        success: "تم إنشاء الحساب بنجاح، جاري تحويلك لاستكمال بياناتك...",
        redirectTo: `/complete-profile?next=${encodeURIComponent(safeNext)}`,
      };
    }

    return {
      success: "تم إنشاء الحساب بنجاح، جاري التحويل...",
      redirectTo: safeNext,
    };
  }

  return {
    success: GENERIC_SIGNUP_SUCCESS,
    needsEmailConfirmation: true,
    pendingEmail: email,
  };
}
