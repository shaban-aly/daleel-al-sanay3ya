"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { mapAuthErrorMessage, resolveOrigin } from "./action-helpers";
import { getSafeNextPath, syncClientProfile } from "./sync-profile";
import {
  getBlockedRoleErrorMessage,
  type ClientAuthActionState,
} from "./types";

export async function resendConfirmationEmailAction(
  email: string,
  nextPath?: string
): Promise<{ error?: string; success?: string }> {
  const cleanEmail = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return { error: "يرجى إدخال بريد إلكتروني صحيح." };
  }

  const safeNext = getSafeNextPath(nextPath);
  const origin = await resolveOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: cleanEmail,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(safeNext)}`,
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

  if (!email || !email.includes("@")) {
    return {
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }

  const origin = await resolveOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });

  if (error) {
    return { error: mapAuthErrorMessage(error.message) };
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

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "انتهت صلاحية رابط الاستعادة. يرجى طلب رابط جديد.",
    };
  }

  const {
    needsCompletion,
    isBanned,
    isDeleted,
    isEmailUnconfirmed,
    blockedRole,
    roleVerificationFailed,
  } = await syncClientProfile(supabase, user);

  if (blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: getBlockedRoleErrorMessage(blockedRole) };
  }

  if (roleVerificationFailed) {
    return {
      error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }

  if (isEmailUnconfirmed) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "يرجى تأكيد بريدك الإلكتروني أولاً قبل تغيير كلمة المرور." };
  }

  if (isBanned || isDeleted) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: isDeleted
        ? "تم حذف هذا الحساب ولا يمكن تعديله."
        : "تم تقييد هذا الحساب من قِبل الإدارة ولا يمكن تغيير كلمة المرور.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: mapAuthErrorMessage(error.message) };
  }

  if (needsCompletion) {
    redirect("/complete-profile?next=/account");
  }

  redirect("/account?passwordUpdated=1");
}
