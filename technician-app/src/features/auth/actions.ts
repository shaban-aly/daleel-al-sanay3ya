"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  mapAuthErrorMessage,
  resolveSafeOrigin,
  resolveSafePostAuthPath,
} from "./action-helpers";
import {
  EMAIL_FORMAT_REGEX,
  validateTechEmailDomain,
} from "./email-validation";
import {
  getTechnicianRowSummary,
  isTechnicianEmailVerified,
  verifyTechnicianExclusiveRole,
} from "./queries";
import {
  getBlockedRoleErrorMessage,
  type TechAuthActionState,
} from "./types";

const GENERIC_SIGNUP_SUCCESS =
  "تم إرسال رسالة تأكيد إلى بريدك الإلكتروني إذا لم يكن مسجلاً من قبل. يرجى فحص صندوق الوارد أو الرسائل غير المرغوب فيها.";

function revalidateTechAuthPaths() {
  revalidatePath("/");
  revalidatePath("/login");
  revalidatePath("/onboarding");
  revalidatePath("/dashboard");
}

export async function signInWithPasswordAction(
  _prevState: TechAuthActionState,
  formData: FormData
): Promise<TechAuthActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const requestedNext = String(formData.get("next") || "");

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

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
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
    const mapped = mapAuthErrorMessage(rawMsg);
    return {
      error: mapped.text,
      smtpFallbackSuggested: mapped.isSmtpError,
      fieldValues: { email },
    };
  }

  const emailVerified = await isTechnicianEmailVerified(
    supabase,
    data.user.email_confirmed_at
  );
  if (!emailVerified) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: "يرجى تأكيد بريدك الإلكتروني أولاً من الرابط المرسل إليك.",
      needsEmailConfirmation: true,
      pendingEmail: email,
      fieldValues: { email },
    };
  }

  const roleCheck = await verifyTechnicianExclusiveRole(supabase);
  if (roleCheck.blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: getBlockedRoleErrorMessage(roleCheck.blockedRole),
      fieldValues: { email },
    };
  }

  if (!roleCheck.allowed) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
      fieldValues: { email },
    };
  }

  const { technician } = await getTechnicianRowSummary(supabase, data.user.id);
  revalidateTechAuthPaths();

  const defaultTarget = technician ? "/dashboard" : "/onboarding";
  const targetUrl = resolveSafePostAuthPath(requestedNext, defaultTarget);

  return {
    success: "تم تسجيل الدخول بنجاح، جاري التحويل...",
    redirectTo: technician ? targetUrl : "/onboarding",
  };
}

export async function signUpWithPasswordAction(
  _prevState: TechAuthActionState,
  formData: FormData
): Promise<TechAuthActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email || email.length > 254 || !EMAIL_FORMAT_REGEX.test(email)) {
    return {
      fieldValues: { email },
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }

  const emailValidation = validateTechEmailDomain(email);
  if (!emailValidation.valid) {
    return {
      fieldValues: { email },
      fieldErrors: {
        email: emailValidation.reason || "يرجى إدخال بريد إلكتروني صحيح.",
      },
    };
  }

  if (password.length < 6) {
    return {
      fieldValues: { email },
      fieldErrors: { password: "كلمة المرور يجب أن تكون 6 أحرف على الأقل." },
    };
  }

  const origin = await resolveSafeOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { account_type: "technician" },
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
    },
  });

  if (error) {
    const mapped = mapAuthErrorMessage(error.message);
    return {
      error: mapped.text,
      smtpFallbackSuggested: mapped.isSmtpError,
      fieldValues: { email },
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
    const emailVerified = await isTechnicianEmailVerified(
      supabase,
      data.user.email_confirmed_at
    );
    if (!emailVerified) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        success: GENERIC_SIGNUP_SUCCESS,
        needsEmailConfirmation: true,
        pendingEmail: email,
      };
    }

    const roleCheck = await verifyTechnicianExclusiveRole(supabase);
    if (roleCheck.blockedRole) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        error: getBlockedRoleErrorMessage(roleCheck.blockedRole),
        fieldValues: { email },
      };
    }

    if (!roleCheck.allowed) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
        fieldValues: { email },
      };
    }

    const { technician } = await getTechnicianRowSummary(supabase, data.user.id);
    revalidateTechAuthPaths();

    return {
      success: "تم إنشاء الحساب بنجاح، جاري التحويل...",
      redirectTo: technician ? "/dashboard" : "/onboarding",
    };
  }

  return {
    success: GENERIC_SIGNUP_SUCCESS,
    needsEmailConfirmation: true,
    pendingEmail: email,
  };
}

export async function resendConfirmationEmailAction(
  email: string
): Promise<{
  error?: string;
  success?: string;
  smtpFallbackSuggested?: boolean;
}> {
  const cleanEmail = email.trim();
  if (
    !cleanEmail ||
    cleanEmail.length > 254 ||
    !EMAIL_FORMAT_REGEX.test(cleanEmail)
  ) {
    return { error: "يرجى إدخال بريد إلكتروني صحيح." };
  }

  const origin = await resolveSafeOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: cleanEmail,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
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

  if (!email || email.length > 254 || !EMAIL_FORMAT_REGEX.test(email)) {
    return {
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }

  const origin = await resolveSafeOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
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

  const emailVerified = await isTechnicianEmailVerified(
    supabase,
    user.email_confirmed_at
  );
  if (!emailVerified) {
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

  const { technician } = await getTechnicianRowSummary(supabase, user.id);
  revalidateTechAuthPaths();

  return {
    success: "تم تحديث كلمة المرور بنجاح، جاري التحويل...",
    redirectTo: technician ? "/dashboard" : "/onboarding",
  };
}
