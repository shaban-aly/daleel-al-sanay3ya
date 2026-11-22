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
