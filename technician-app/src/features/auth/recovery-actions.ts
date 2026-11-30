"use server";

import { revalidatePath } from "next/cache";
import { getTurnstileSiteKey } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { mapAuthErrorMessage, resolveSafeOrigin } from "./action-helpers";
import { EMAIL_FORMAT_REGEX } from "./email-validation";
import {
  getTechnicianRowSummary,
  isTechnicianEmailVerified,
  verifyTechnicianExclusiveRole,
} from "./queries";
import {
  getBlockedRoleErrorMessage,
  type TechAuthActionState,
} from "./types";

function revalidateTechAuthPaths() {
  revalidatePath("/");
  revalidatePath("/login");
  revalidatePath("/onboarding");
  revalidatePath("/dashboard");
}

export async function resendConfirmationEmailAction(
  email: string,
  captchaToken?: string
): Promise<{
  error?: string;
  success?: string;
  smtpFallbackSuggested?: boolean;
}> {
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

  const origin = await resolveSafeOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: cleanEmail,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
      ...(cleanToken ? { captchaToken: cleanToken } : {}),
    },
  });

  if (error) {
    const mapped = mapAuthErrorMessage(error.message);
    return {
      error: mapped.text,
      smtpFallbackSuggested: mapped.isSmtpError,
    };
  }

  return {
    success:
      "تم إعادة إرسال رابط التأكيد إلى بريدك الإلكتروني. يرجى فحص صندوق الوارد أو الرسائل غير المرغوب فيها.",
  };
}

export async function requestPasswordResetAction(
  _prevState: TechAuthActionState,
  formData: FormData
): Promise<TechAuthActionState> {
  const email = String(formData.get("email") || "").trim();
  const captchaToken = String(formData.get("captchaToken") || "").trim();

  if (!email || email.length > 254 || !EMAIL_FORMAT_REGEX.test(email)) {
    return {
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
    const mapped = mapAuthErrorMessage(error.message);
    return {
      error: mapped.text,
      smtpFallbackSuggested: mapped.isSmtpError,
      fieldValues: { email },
    };
  }

  return {
    success:
      "إذا كان البريد الإلكتروني مسجلاً لدينا، فستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور.",
  };
}

export async function updatePasswordAction(
  _prevState: TechAuthActionState,
  formData: FormData
): Promise<TechAuthActionState> {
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
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      error: "انتهت صلاحية رابط الاستعادة. يرجى طلب رابط جديد.",
    };
  }

  const emailCheck = await isTechnicianEmailVerified(
    supabase,
    user.email_confirmed_at
  );
  if (emailCheck.verificationFailed) {
    return {
      error: "تعذر التحقق من حالة الحساب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }
  if (!emailCheck.verified) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: "يرجى تأكيد بريدك الإلكتروني أولاً قبل تغيير كلمة المرور.",
    };
  }

  const roleCheck = await verifyTechnicianExclusiveRole(supabase);
  if (roleCheck.blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: getBlockedRoleErrorMessage(roleCheck.blockedRole),
    };
  }

  if (!roleCheck.allowed) {
    return {
      error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const mapped = mapAuthErrorMessage(error.message);
    return { error: mapped.text };
  }

  const { technician, error: techLookupError } = await getTechnicianRowSummary(
    supabase,
    user.id
  );
  revalidateTechAuthPaths();

  if (techLookupError) {
    return {
      error:
        "تم تحديث كلمة المرور بنجاح، ولكن تعذر التحقق من بيانات الحساب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }

  return {
    success: "تم تحديث كلمة المرور بنجاح، جاري التحويل...",
    redirectTo: technician ? "/dashboard" : "/onboarding",
  };
}
