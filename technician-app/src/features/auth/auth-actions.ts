"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getTurnstileSiteKey } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import {
  mapAuthErrorMessage,
  resolveSafeOrigin,
  resolveSafePostAuthPath,
} from "./action-helpers";
import {
  EMAIL_FORMAT_REGEX,
  validateTechEmailDomain,
  validateTechEmailMx,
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

async function verifySignedInTechnicianAccess(params: {
  supabase: SupabaseClient;
  userId: string;
  emailConfirmedAt?: string | null;
  email: string;
  unconfirmedAsSignupSuccess?: boolean;
}): Promise<
  | { ok: true; hasTechnician: boolean }
  | { ok: false; state: TechAuthActionState }
> {
  const {
    supabase,
    userId,
    emailConfirmedAt,
    email,
    unconfirmedAsSignupSuccess = false,
  } = params;

  const emailCheck = await isTechnicianEmailVerified(supabase, emailConfirmedAt);
  if (emailCheck.verificationFailed) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      ok: false,
      state: {
        error: "تعذر التحقق من حالة الحساب حالياً. يرجى المحاولة مرة أخرى.",
        fieldValues: { email },
      },
    };
  }
  if (!emailCheck.verified) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      ok: false,
      state: unconfirmedAsSignupSuccess
        ? {
            success: GENERIC_SIGNUP_SUCCESS,
            needsEmailConfirmation: true,
            pendingEmail: email,
          }
        : {
            error: "يرجى تأكيد بريدك الإلكتروني أولاً من الرابط المرسل إليك.",
            needsEmailConfirmation: true,
            pendingEmail: email,
            fieldValues: { email },
          },
    };
  }

  const roleCheck = await verifyTechnicianExclusiveRole(supabase);
  if (roleCheck.blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      ok: false,
      state: {
        error: getBlockedRoleErrorMessage(roleCheck.blockedRole),
        fieldValues: { email },
      },
    };
  }

  if (!roleCheck.allowed) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      ok: false,
      state: {
        error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
        fieldValues: { email },
      },
    };
  }

  const { technician, error: techLookupError } = await getTechnicianRowSummary(
    supabase,
    userId
  );
  if (techLookupError) {
    return {
      ok: false,
      state: {
        error: "تعذر التحقق من بيانات الحساب حالياً. يرجى المحاولة مرة أخرى.",
        fieldValues: { email },
      },
    };
  }

  return { ok: true, hasTechnician: Boolean(technician) };
}

export async function signInWithPasswordAction(
  _prevState: TechAuthActionState,
  formData: FormData
): Promise<TechAuthActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const requestedNext = String(formData.get("next") || "");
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
    const mapped = mapAuthErrorMessage(rawMsg);
    return {
      error: mapped.text,
      smtpFallbackSuggested: mapped.isSmtpError,
      fieldValues: { email },
    };
  }

  const accessCheck = await verifySignedInTechnicianAccess({
    supabase,
    userId: data.user.id,
    emailConfirmedAt: data.user.email_confirmed_at,
    email,
  });
  if (!accessCheck.ok) return accessCheck.state;

  revalidateTechAuthPaths();
  const targetUrl = resolveSafePostAuthPath(requestedNext, "/dashboard");

  return {
    success: "تم تسجيل الدخول بنجاح، جاري التحويل...",
    redirectTo: accessCheck.hasTechnician ? targetUrl : "/onboarding",
  };
}

export async function signUpWithPasswordAction(
  _prevState: TechAuthActionState,
  formData: FormData
): Promise<TechAuthActionState> {
  const fullName = String(formData.get("full_name") || "")
    .trim()
    .replace(/\s+/g, " ");
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const captchaToken = String(formData.get("captchaToken") || "").trim();

  if (fullName.length < 2 || fullName.length > 80) {
    return {
      fieldValues: { email, full_name: fullName },
      fieldErrors: {
        full_name: "يرجى إدخال الاسم الكامل (من 2 إلى 80 حرفاً).",
      },
    };
  }

  if (!email || email.length > 254 || !EMAIL_FORMAT_REGEX.test(email)) {
    return {
      fieldValues: { email, full_name: fullName },
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }

  const emailValidation = validateTechEmailDomain(email);
  if (!emailValidation.valid) {
    return {
      fieldValues: { email, full_name: fullName },
      fieldErrors: {
        email: emailValidation.reason || "يرجى إدخال بريد إلكتروني صحيح.",
      },
    };
  }

  const mxValidation = await validateTechEmailMx(email);
  if (!mxValidation.valid) {
    return {
      fieldValues: { email, full_name: fullName },
      fieldErrors: {
        email: mxValidation.reason || "يرجى إدخال بريد إلكتروني صحيح.",
      },
    };
  }

  if (password.length < 6) {
    return {
      fieldValues: { email, full_name: fullName },
      fieldErrors: { password: "كلمة المرور يجب أن تكون 6 أحرف على الأقل." },
    };
  }

  if (getTurnstileSiteKey() && !captchaToken) {
    return {
      fieldValues: { email, full_name: fullName },
      fieldErrors: { captcha: "يرجى إتمام التحقق الأمني أولاً." },
    };
  }

  const origin = await resolveSafeOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { account_type: "technician", full_name: fullName },
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
      ...(captchaToken ? { captchaToken } : {}),
    },
  });

  if (error) {
    const mapped = mapAuthErrorMessage(error.message);
    return {
      error: mapped.text,
      smtpFallbackSuggested: mapped.isSmtpError,
      fieldValues: { email, full_name: fullName },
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
    const accessCheck = await verifySignedInTechnicianAccess({
      supabase,
      userId: data.user.id,
      emailConfirmedAt: data.user.email_confirmed_at,
      email,
      unconfirmedAsSignupSuccess: true,
    });
    if (!accessCheck.ok) return accessCheck.state;

    revalidateTechAuthPaths();
    return {
      success: "تم إنشاء الحساب بنجاح، جاري التحويل...",
      redirectTo: accessCheck.hasTechnician ? "/dashboard" : "/onboarding",
    };
  }

  return {
    success: GENERIC_SIGNUP_SUCCESS,
    needsEmailConfirmation: true,
    pendingEmail: email,
  };
}
