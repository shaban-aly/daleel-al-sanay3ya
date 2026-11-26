import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

async function performAdminAuthCheck() {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      status: "unauthenticated" as const,
      error: "يجب تسجيل الدخول أولاً",
    };
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) {
    return {
      status: "unauthorized" as const,
      error: "غير مصرح لك بتنفيذ هذا الإجراء",
    };
  }

  return {
    status: "authorized" as const,
    supabase,
    user,
  };
}

const getCachedAuthCheck = cache(performAdminAuthCheck);

function toAccessResult(
  auth: Awaited<ReturnType<typeof performAdminAuthCheck>>
) {
  if (auth.status !== "authorized") {
    return { ok: false as const, error: auth.error };
  }

  return { ok: true as const, supabase: auth.supabase, user: auth.user };
}

/**
 * التحقق من جلسة المسؤول وإرجاع بياناته
 * يُستخدم في Layouts و Server Components (مشترك في كاش الطلب الواحد)
 */
export async function requireAdmin(): Promise<AdminUser> {
  const auth = await getCachedAuthCheck();

  if (auth.status === "unauthenticated") {
    redirect("/login");
  }

  if (auth.status === "unauthorized") {
    redirect("/login?error=unauthorized");
  }

  const { user } = auth;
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
  const auth = await getCachedAuthCheck();
  return auth.status === "authorized";
}

/**
 * التحقق الموحد غير المخزّن من جلسة وصلاحية المسؤول داخل Server Actions
 */
export async function verifyAdminAccess() {
  const auth = await performAdminAuthCheck();
  return toAccessResult(auth);
}

export type AdminSupabaseClient = Extract<
  Awaited<ReturnType<typeof verifyAdminAccess>>,
  { ok: true }
>["supabase"];

/**
 * نسخة مخزنة مؤقتاً ضمن نطاق الطلب الواحد (Request-Scoped Memoization)
 * تشترك مع requireAdmin() و checkAdminSession() في جولة تحقق واحدة لكل طلب
 */
export async function getCachedAdminAccess() {
  const auth = await getCachedAuthCheck();
  return toAccessResult(auth);
}
