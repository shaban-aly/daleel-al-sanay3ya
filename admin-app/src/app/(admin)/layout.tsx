import * as React from "react";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout";
import { signOut } from "@/features/auth/actions";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // التحقق من جدول admin_users (طبقة حماية ثانية Defense-in-Depth)
  const { data: adminRecord, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !adminRecord) {
    await supabase.auth.signOut();
    redirect("/login?error=unauthorized");
  }

  const adminEmail = user.email || "admin@sanay3ya.local";
  const adminName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    adminEmail.split("@")[0] ||
    "مدير النظام";

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <Sidebar
        adminEmail={adminEmail}
        adminName={adminName}
        onSignOut={signOut}
      />
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
