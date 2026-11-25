"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { mapAuthErrorMessage, resolveOrigin } from "./action-helpers";
import { validateClientEmailDomain } from "./email-validation";
import { getSafeNextPath, syncClientProfile } from "./sync-profile";
import {
  getBlockedRoleErrorMessage,
  type ClientAuthActionState,
} from "./types";

export async function signInWithPasswordAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const safeNext = getSafeNextPath(String(formData.get("next") || "/"));

  if (!email || !email.includes("@")) {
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
  } = await syncClientProfile(supabase, data.user);

  if (blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: getBlockedRoleErrorMessage(blockedRole),
      fieldValues: { email },
    };
  }

  if (roleVerificationFailed) {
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

  if (needsCompletion) {
    redirect(`/complete-profile?next=${encodeURIComponent(safeNext)}`);
  }

  redirect(safeNext);
}

export async function signUpWithPasswordAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const safeNext = getSafeNextPath(String(formData.get("next") || "/"));

  if (fullName.length < 2 || fullName.length > 80) {
    return {
      fieldValues: { full_name: fullName, email },
      fieldErrors: {
        full_name: "الاسم الكامل يجب أن يكون بين حرفين و80 حرفاً.",
      },
    };
  }
  if (!email || !email.includes("@")) {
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

  const emailValidation = await validateClientEmailDomain(email);
  if (!emailValidation.valid) {
    return {
      fieldValues: { full_name: fullName, email },
      fieldErrors: {
        email: emailValidation.reason || "يرجى إدخال بريد إلكتروني صحيح.",
      },
    };
  }

  const origin = await resolveOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, account_type: "client" },
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(safeNext)}`,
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
      error: "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول مباشرة.",
      fieldValues: { full_name: fullName, email },
    };
  }

  if (data.session && data.user) {
    if (!data.user.email_confirmed_at) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        success:
          "تم إنشاء الحساب! تم إرسال رسالة تأكيد إلى بريدك الإلكتروني لتفعيل الحساب.",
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
    } = await syncClientProfile(supabase, data.user);

    if (blockedRole) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        error: getBlockedRoleErrorMessage(blockedRole),
        fieldValues: { full_name: fullName, email },
      };
    }

    if (roleVerificationFailed) {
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

    if (needsCompletion) {
      redirect(`/complete-profile?next=${encodeURIComponent(safeNext)}`);
    }

    redirect(safeNext);
  }

  return {
    success:
      "تم إنشاء الحساب! تم إرسال رسالة تأكيد إلى بريدك الإلكتروني لتفعيل الحساب.",
    needsEmailConfirmation: true,
    pendingEmail: email,
  };
}
