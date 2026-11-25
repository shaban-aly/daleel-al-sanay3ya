import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

/**
 * التحقق من جلسة المسؤول وإرجاع بياناته
 * يُستخدم في Layouts و Server Components
 */
export async function requireAdmin(): Promise<AdminUser> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (!isAdmin) {
    redirect("/login?error=unauthorized");
  }

  const name =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "";

  return {
    id: user.id,
    email: user.email || "",
    name,
  };
}

/**
 * التحقق مما إذا كان المستخدم مسجلاً ولديه صلاحية الإدارة
 * بدون عمل redirect تلقائي (مفيد لصفحة تسجيل الدخول)
 */
export async function checkAdminSession(): Promise<boolean> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return false;
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  return Boolean(isAdmin);
}

/**
 * التحقق الموحد من جلسة وصلاحية المسؤول داخل Server Actions
 */
export async function verifyAdminAccess() {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false as const, error: "يجب تسجيل الدخول أولاً" };
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) {
    return {
      ok: false as const,
      error: "غير مصرح لك بتنفيذ هذا الإجراء",
    };
  }

  return { ok: true as const, supabase, user };
}

export type AdminSupabaseClient = Extract<
  Awaited<ReturnType<typeof verifyAdminAccess>>,
  { ok: true }
>["supabase"];
