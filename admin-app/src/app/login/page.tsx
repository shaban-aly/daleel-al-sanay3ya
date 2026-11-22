import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { LoginForm } from "@/features/auth";

export const metadata = {
  title: "تسجيل الدخول — لوحة الإدارة",
  description: "تسجيل دخول المشرفين للوصول إلى لوحة إدارة دليل الصنايعية",
};

export const instant = false;



function LoginFormSkeleton() {
  return (
    <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-6 md:p-8 max-w-md w-full animate-pulse space-y-6">
      <div className="space-y-2 text-center flex flex-col items-center">
        <div className="size-12 rounded-2xl bg-elevated" />
        <div className="h-6 w-36 bg-elevated rounded-lg" />
        <div className="h-4 w-52 bg-elevated rounded-lg" />
      </div>
      <div className="space-y-4 pt-2">
        <div className="h-12 bg-elevated rounded-xl" />
        <div className="h-12 bg-elevated rounded-xl" />
        <div className="h-12 bg-elevated rounded-xl" />
      </div>
    </div>
  );
}

export default async function LoginPage() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: adminRecord } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminRecord) {
      redirect("/");
    }
  }

  return (
    <main className="bg-background min-h-screen flex items-center justify-center p-4">
      <Suspense fallback={<LoginFormSkeleton />}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
