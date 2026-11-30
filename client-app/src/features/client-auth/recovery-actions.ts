"use server";

import { revalidatePath } from "next/cache";
import { getTurnstileSiteKey } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { mapAuthErrorMessage, resolveSafeOrigin } from "./action-helpers";
import { EMAIL_FORMAT_REGEX } from "./email-validation";
import { requireVerifiedClient } from "./server-guard";
import { getSafeNextPath } from "./sync-profile";
import {
  getBlockedRoleErrorMessage,
  type ClientAuthActionState,
} from "./types";

export async function resendConfirmationEmailAction(
  email: string,
  nextPath?: string,
  captchaToken?: string
): Promise<{ error?: string; success?: string }> {
  const cleanEmail = email.trim();
  const cleanToken = (captchaToken || "").trim();
  if (
    !cleanEmail ||
    cleanEmail.length > 254 ||
    !EMAIL_FORMAT_REGEX.test(cleanEmail)
  ) {
    return { error: "يرجى إدخال بريد إلكتروني صحيح." };
  }

  if (getTurnstileSiteKey() && !cleanToken) {
    return { error: "يرجى إتمام التحقق الأمني أولاً." };
  }

  const safeNext = getSafeNextPath(nextPath);
  const origin = await resolveSafeOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: cleanEmail,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(safeNext)}`,
      ...(cleanToken ? { captchaToken: cleanToken } : {}),
    },
  });

  if (error) {
    return { error: mapAuthErrorMessage(error.message) };
  }

  return {
    success:
      "تم إعادة إرسال رابط التأكيد إلى بريدك الإلكتروني. يرجى فحص صندوق الوارد أو الرسائل غير المرغوب فيها.",
  };
}

export async function requestPasswordResetAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const email = String(formData.get("email") || "").trim();
  const captchaToken = String(formData.get("captchaToken") || "").trim();

  if (!email || email.length > 254 || !EMAIL_FORMAT_REGEX.test(email)) {
    return {
      fieldValues: { email },
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }

  if (getTurnstileSiteKey() && !captchaToken) {
    return {
      fieldValues: { email },
      fieldErrors: { captcha: "يرجى إتمام التحقق الأمني أولاً." },
    };
  }

  const origin = await resolveSafeOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
    ...(captchaToken ? { captchaToken } : {}),
  });

  if (error) {
    return {
      fieldValues: { email },
      error: mapAuthErrorMessage(error.message),
    };
  }

  return {
    success:
      "إذا كان البريد الإلكتروني مسجلاً لدينا، فستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور.",
  };
}

export async function updatePasswordAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (password.length < 6) {
    return {
      fieldErrors: { password: "كلمة المرور يجب أن تكون 6 أحرف على الأقل." },
    };
  }

  if (password !== confirmPassword) {
    return {
      fieldErrors: { confirmPassword: "كلمتا المرور غير متطابقتين." },
    };
  }

  const guard = await requireVerifiedClient({
    syncIfMissing: true,
    requireCompletedProfile: false,
  });

  if (!guard.ok) {
    switch (guard.status) {
      case "unauthenticated":
        return {
          error: "انتهت صلاحية رابط الاستعادة. يرجى طلب رابط جديد.",
        };
      case "blocked_role":
        await guard.supabase.auth.signOut({ scope: "local" });
        return { error: getBlockedRoleErrorMessage(guard.blockedRole) };
      case "verification_failed":
      case "profile_sync_error":
        return {
          error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
        };
      case "unconfirmed":
        await guard.supabase.auth.signOut({ scope: "local" });
        return {
          error: "يرجى تأكيد بريدك الإلكتروني أولاً قبل تغيير كلمة المرور.",
        };
      case "banned_or_deleted":
        await guard.supabase.auth.signOut({ scope: "local" });
        return {
          error: guard.isDeleted
            ? "تم حذف هذا الحساب ولا يمكن تعديله."
            : "تم تقييد هذا الحساب من قِبل الإدارة ولا يمكن تغيير كلمة المرور.",
        };
      case "incomplete_profile":
        return {
          error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
        };
    }
  }

  const { supabase, profile } = guard;
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: mapAuthErrorMessage(error.message) };
  }

  revalidatePath("/login");
  revalidatePath("/complete-profile");
  revalidatePath("/account");

  const targetUrl = !profile.profile_completed
    ? "/complete-profile?next=/account"
    : "/account?passwordUpdated=1";

  return {
    success: "تم تحديث كلمة المرور بنجاح، جاري التحويل...",
    redirectTo: targetUrl,
  };
}
