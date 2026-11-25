"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CACHE_TAGS } from "@/lib/cache";
import { getSiteUrl } from "@/lib/constants";
import { sanitizeEgyptianPhone } from "@/lib/utils";
import { validateClientEmailDomain } from "./email-validation";
import { getSafeNextPath, syncClientProfile } from "./sync-profile";
import type { ClientAuthActionState } from "./types";

async function resolveOrigin(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host");
    const proto = h.get("x-forwarded-proto") || "http";
    if (host) {
      return `${proto}://${host}`;
    }
  } catch {
    // استخدام رابط الموقع الافتراضي
  }
  return getSiteUrl();
}

function mapAuthErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  }
  if (lower.includes("email not confirmed")) {
    return "يرجى تأكيد بريدك الإلكتروني أولاً من الرابط المرسل إليك.";
  }
  if (lower.includes("user already registered")) {
    return "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول مباشرة.";
  }
  if (lower.includes("password should be at least")) {
    return "كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "تم إرسال عدة محاولات في وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.";
  }
  return "حدث خطأ غير متوقع أثناء المصادقة. يرجى المحاولة مرة أخرى.";
}

export async function signInWithPasswordAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const safeNext = getSafeNextPath(String(formData.get("next") || "/"));

  if (!email || !email.includes("@")) {
    return {
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }
  if (!password) {
    return {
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
      };
    }
    return {
      error: mapAuthErrorMessage(rawMsg),
    };
  }

  if (!data.user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: "يرجى تأكيد بريدك الإلكتروني أولاً من الرابط المرسل إليك.",
      needsEmailConfirmation: true,
      pendingEmail: email,
    };
  }

  const { needsCompletion, isBanned, isDeleted } = await syncClientProfile(
    supabase,
    data.user
  );

  if (isBanned || isDeleted) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      error: isDeleted
        ? "تم حذف هذا الحساب ولا يمكن استخدامه."
        : "تم تقييد هذا الحساب من قِبل الإدارة ولا يمكن تسجيل الدخول.",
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
      fieldErrors: {
        full_name: "الاسم الكامل يجب أن يكون بين حرفين و80 حرفاً.",
      },
    };
  }
  if (!email || !email.includes("@")) {
    return {
      fieldErrors: { email: "يرجى إدخال بريد إلكتروني صحيح." },
    };
  }
  if (password.length < 6) {
    return {
      fieldErrors: { password: "كلمة المرور يجب أن تكون 6 أحرف على الأقل." },
    };
  }

  const emailValidation = await validateClientEmailDomain(email);
  if (!emailValidation.valid) {
    return {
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
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(safeNext)}`,
    },
  });

  if (error) {
    return { error: mapAuthErrorMessage(error.message) };
  }

  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return {
      error: "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول مباشرة.",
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

    const { needsCompletion, isBanned, isDeleted } = await syncClientProfile(
      supabase,
      data.user
    );

    if (isBanned || isDeleted) {
      await supabase.auth.signOut({ scope: "local" });
      return {
        error: "هذا الحساب مقيد ولا يمكن استخدامه.",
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

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: mapAuthErrorMessage(error.message) };
  }

  const { needsCompletion, isBanned, isDeleted, isEmailUnconfirmed } =
    await syncClientProfile(supabase, user);

  if (isEmailUnconfirmed) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/login?error=unconfirmed");
  }

  if (isBanned || isDeleted) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/login?error=restricted");
  }

  if (needsCompletion) {
    redirect("/complete-profile?next=/account");
  }

  redirect("/account?passwordUpdated=1");
}

export async function completeClientProfileAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();
  const safeNext = getSafeNextPath(String(formData.get("next") || "/"));

  if (fullName.length < 2 || fullName.length > 80) {
    return {
      fieldErrors: {
        full_name: "يرجى إدخال اسم صحيح بين حرفين و80 حرفاً.",
      },
    };
  }

  let sanitizedPhone: string | null = null;
  if (rawPhone.length > 0) {
    sanitizedPhone = sanitizeEgyptianPhone(rawPhone);
    if (!sanitizedPhone) {
      return {
        fieldErrors: {
          phone:
            "رقم الهاتف غير صالح. يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).",
        },
      };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }

  if (!user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/login?error=unconfirmed");
  }

  const { profile, isBanned, isDeleted } = await syncClientProfile(
    supabase,
    user
  );

  if (!profile) {
    return { error: "تعذر تحميل بيانات الحساب. يرجى المحاولة مرة أخرى." };
  }

  if (isBanned || isDeleted) {
    return { error: "حسابك مقيد ولا يمكن تعديل بياناته." };
  }

  const { error } = await supabase
    .from("client_profiles")
    .update({
      full_name: fullName,
      phone: sanitizedPhone,
      profile_completed: true,
    })
    .eq("user_id", user.id);

  if (error) {
    console.error("Error completing client profile:", error);
    return { error: "حدث خطأ أثناء حفظ البيانات. يرجى المحاولة مرة أخرى." };
  }

  revalidatePath("/complete-profile");
  revalidatePath("/account");
  redirect(safeNext);
}

export async function updateClientProfileAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();

  if (fullName.length < 2 || fullName.length > 80) {
    return {
      fieldErrors: {
        full_name: "يرجى إدخال اسم صحيح بين حرفين و80 حرفاً.",
      },
    };
  }

  let sanitizedPhone: string | null = null;
  if (rawPhone.length > 0) {
    sanitizedPhone = sanitizeEgyptianPhone(rawPhone);
    if (!sanitizedPhone) {
      return {
        fieldErrors: {
          phone:
            "رقم الهاتف غير صالح. يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).",
        },
      };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "يجب تسجيل الدخول أولاً." };
  }

  if (!user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "يرجى تأكيد بريدك الإلكتروني أولاً قبل تعديل البيانات." };
  }

  const { data: currentProfile } = await supabase
    .from("client_profiles")
    .select("is_banned, is_deleted")
    .eq("user_id", user.id)
    .maybeSingle();

  if (currentProfile?.is_banned || currentProfile?.is_deleted) {
    return { error: "حسابك مقيد ولا يمكن تعديل البيانات." };
  }

  const { error } = await supabase
    .from("client_profiles")
    .update({
      full_name: fullName,
      phone: sanitizedPhone,
      profile_completed: true,
    })
    .eq("user_id", user.id);

  if (error) {
    console.error("Error updating client profile:", error);
    return { error: "تعذر حفظ التعديلات. يرجى المحاولة مرة أخرى." };
  }

  // تحديث أسماء المقيّمين في صفحات الصنايعية التي قيّمها العميل
  const { data: authoredReviews } = await supabase
    .from("technician_reviews")
    .select("technician_id")
    .eq("user_id", user.id)
    .eq("status", "published")
    .limit(30);

  for (const rev of authoredReviews || []) {
    if (rev.technician_id) {
      revalidateTag(CACHE_TAGS.technician(rev.technician_id), { expire: 0 });
    }
  }

  revalidatePath("/account");
  return { success: "تم حفظ بياناتك بنجاح." };
}

export async function signOutClientAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
