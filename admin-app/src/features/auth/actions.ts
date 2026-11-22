"use server";

import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";

export interface AuthActionState {
  error?: string;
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

  if (!email || !password) {
    return { error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" };
  }

  const supabase = await createServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" };
  }

  // التحقق من أن المستخدم مسجل في جدول admin_users
  const { data: adminRecord, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (adminError || !adminRecord) {
    await supabase.auth.signOut();
    return { error: "هذا الحساب ليس لديه صلاحيات الإدارة" };
  }

  redirect("/");
}

/**
 * تسجيل الخروج من لوحة الإدارة
 */
export async function signOut(): Promise<void> {
  const supabase = await createServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
