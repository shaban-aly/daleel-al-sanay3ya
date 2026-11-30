"use server";

import { redirect } from "next/navigation";
import { getTurnstileSiteKey } from "@/lib/constants";
import { createServerClient } from "@/lib/supabase/server";

export interface AuthActionState {
  error?: string;
  fieldErrors?: { captcha?: string };
}

/**
 * تسجيل الدخول كمسؤول في لوحة الإدارة
 */
export async function signIn(
  prevState: AuthActionState | null,
  formData: FormData
): Promise<AuthActionState> {
  const email = formData.get("email")?.toString().trim();
  const password = formData.get("password")?.toString();
  const captchaToken = String(formData.get("captchaToken") || "").trim();

  if (!email || !password) {
    return { error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" };
  }

  if (getTurnstileSiteKey() && !captchaToken) {
    return { fieldErrors: { captcha: "يرجى إتمام التحقق الأمني أولاً." } };
  }

  const supabase = await createServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
    ...(captchaToken ? { options: { captchaToken } } : {}),
  });

  if (error || !data.user) {
    const message = error?.message?.toLowerCase() ?? "";
    if (message.includes("captcha") || message.includes("turnstile")) {
      return { error: "تعذر التحقق الأمني، يرجى إعادة المحاولة." };
    }
    return { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" };
  }

  // التحقق من صلاحيات الإدارة عبر دالة RPC الموحدة is_admin
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");

  if (adminError || !isAdmin) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "هذا الحساب ليس لديه صلاحيات الإدارة" };
  }

  redirect("/");
}

/**
 * تسجيل الخروج من لوحة الإدارة
 */
export async function signOut(): Promise<void> {
  const supabase = await createServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
